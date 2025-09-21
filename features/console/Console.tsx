import React, { useState, useCallback, useRef } from 'react';
import { ProjectState } from '../../hooks/useProjectPersistence';
// FIX: Import missing types.
import { Interaction, InteractionType, TextStreamPayload } from '../../types';
import { TerminalInput } from '../../components/TerminalInput';
import { TerminalOutput } from '../../components/TerminalOutput';
import { generateTextStream } from '../../services/geminiService';

interface ConsoleProps {
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

const AVAILABLE_MODELS = ['gemini-2.5-flash'];

export const Console: React.FC<ConsoleProps> = ({ project, onStateChange }) => {
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const setInteractions = (updater: (interactions: Interaction[]) => Interaction[]) => {
        onStateChange(draft => {
            draft.interactions = updater(draft.interactions);
        });
    };

    const handleTextSubmit = useCallback(async (prompt: string, model: string, systemPrompt?: string) => {
        setIsLoading(true);
        const newInteractionId = `interaction_${Date.now()}`;

        const newInteraction: Interaction = {
            id: newInteractionId,
            type: InteractionType.TEXT,
            prompt,
            model,
            payload: { streamedContent: '' },
            isLoading: true,
            error: null,
        };

        setInteractions(current => [...current, newInteraction]);
        
        try {
            const stream = generateTextStream(prompt, model, systemPrompt);
            for await (const chunk of stream) {
                const chunkText = chunk.text;
                if (chunkText) {
                    setInteractions(current => current.map(i =>
                        i.id === newInteractionId
                            ? { ...i, payload: { ...i.payload, streamedContent: (i.payload as TextStreamPayload).streamedContent + chunkText } }
                            : i
                    ));
                }
            }
        } catch (err) {
            setInteractions(current => current.map(i =>
                i.id === newInteractionId ? { ...i, error: err instanceof Error ? err.message : 'An error occurred.' } : i
            ));
        } finally {
             setInteractions(current => current.map(i =>
                i.id === newInteractionId ? { ...i, isLoading: false } : i
            ));
            setIsLoading(false);
        }
    }, [onStateChange]);

    const handleRerun = (interaction: Interaction) => {
        setInteractions(current => current.filter(i => i.id !== interaction.id));
        handleTextSubmit(interaction.prompt, interaction.model, project.textSystemPrompt);
    };
    
    const handleSendToBoom = (text: string) => {
        onStateChange(draft => {
            draft.fusionInitialPrompt = text;
        });
        alert('Prompt sent to Boom tab for image generation!');
    };
    
    React.useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [project.interactions, isLoading]);


    return (
        <div className="flex flex-col h-full bg-gray-900/50 border border-gray-800 rounded-lg">
            <div ref={scrollRef} className="flex-grow p-4 space-y-4 overflow-y-auto">
                {project.interactions.map(interaction => (
                    <TerminalOutput
                        key={interaction.id}
                        interaction={interaction}
                        onRerun={() => handleRerun(interaction)}
                        onSendToImageEditor={handleSendToBoom}
                    />
                ))}
                {project.interactions.length === 0 && (
                    <div className="text-center text-gray-500 pt-10">
                        <p>Welcome to the Console. Start by typing a prompt below.</p>
                    </div>
                )}
            </div>
            <div className="flex-shrink-0 p-4 border-t border-gray-800">
                <TerminalInput
                    onSubmit={(prompt) => handleTextSubmit(prompt, project.textModel, project.textSystemPrompt)}
                    placeholder="Type your prompt here... (Shift+Enter for new line)"
                    disabled={isLoading}
                    availableModels={AVAILABLE_MODELS}
                    selectedModel={project.textModel}
                    onModelChange={(model) => onStateChange(draft => { draft.textModel = model; })}
                    systemPrompt={project.textSystemPrompt}
                    onSystemPromptChange={(prompt) => onStateChange(draft => { draft.textSystemPrompt = prompt; })}
                    title="gemini-2.5-flash"
                    subtitle="Text Generation"
                />
            </div>
        </div>
    );
};
