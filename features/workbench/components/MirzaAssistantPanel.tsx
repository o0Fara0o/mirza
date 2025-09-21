import React, { useState, useEffect, useMemo } from 'react';
import { ProjectState } from '../../../hooks/useProjectPersistence';
import { Asset, CharacterAsset, SceneAsset, Suggestion, ScriptAsset, WorkbenchNode, WorkbenchEdge } from '../../../types';
import { Bot, Sparkles, BrainCircuit, PenSquare, Play, StopCircle } from 'lucide-react';
import { generateImage, generateSuggestionsJSON, generateScriptFromContext } from '../../../services/geminiService';
import { AssetEditor } from './AssetDetailView';
import { Type } from '@google/genai';

interface MirzaAssistantPanelProps {
    assets: Asset[]; // Now accepts multiple assets
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

const ActionButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ children, ...props }) => (
    <button
        {...props}
        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
    >
        {children}
    </button>
);

const SuggestionCard: React.FC<{ title: string, content: string, onApply: () => void }> = ({ title, content, onApply }) => (
    <div className="p-3 bg-gray-900/50 border border-gray-700 rounded-md">
        <h5 className="font-semibold text-purple-400 text-sm">{title}</h5>
        <p className="text-xs text-gray-400 mt-1 mb-2">{content}</p>
        <button onClick={onApply} className="text-xs font-bold text-cyan-400 hover:underline">Apply</button>
    </div>
);


export const MirzaAssistantPanel: React.FC<MirzaAssistantPanelProps> = ({ assets, project, onStateChange }) => {
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [isGeneratingScript, setIsGeneratingScript] = useState(false);
    const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
    const [suggestionError, setSuggestionError] = useState<string | null>(null);
    const [currentlyPlayingScriptId, setCurrentlyPlayingScriptId] = useState<string | null>(null);

    // Memoize voices so we don't query the browser on every render
    const systemVoices = useMemo(() => window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')), []);

    useEffect(() => {
        const handleVoicesChanged = () => {
            // This is to refresh voices if they load asynchronously, though memoization helps.
        };
        window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
        
        // Cleanup function to stop any speech when the component unmounts or selected assets change
        return () => {
            window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
            if (currentlyPlayingScriptId) {
                onStateChange(draft => {
                    const script = draft.assets.scripts.find(s => s.id === currentlyPlayingScriptId);
                    if (script) script.isPlayingAudio = false;
                });
            }
        };
    }, [currentlyPlayingScriptId, onStateChange]);
    
    useEffect(() => {
        // If the selected asset changes, stop the audio.
        const activeScriptIsSelected = assets.some(a => a.id === currentlyPlayingScriptId);
        if (!activeScriptIsSelected && currentlyPlayingScriptId) {
            window.speechSynthesis.cancel();
            setCurrentlyPlayingScriptId(null);
        }
    }, [assets, currentlyPlayingScriptId]);

    const asset = assets.length === 1 ? assets[0] : null;

    const handleGenerateImage = async (assetToUpdate: CharacterAsset | SceneAsset) => {
        if (!assetToUpdate.visualPrompt?.trim()) return;

        onStateChange(draft => {
            const collection = assetToUpdate.type === 'character' ? draft.assets.characters : draft.assets.scenes;
            const foundAsset = collection.find(a => a.id === assetToUpdate.id);
            if (foundAsset) {
                foundAsset.isGeneratingImage = true;
                foundAsset.generationError = null;
            }
        });
        
        try {
            const imageUrl = await generateImage(assetToUpdate.visualPrompt);
             onStateChange(draft => {
                const collection = assetToUpdate.type === 'character' ? draft.assets.characters : draft.assets.scenes;
                const foundAsset = collection.find(a => a.id === assetToUpdate.id);
                if (foundAsset) {
                    foundAsset.imageUrl = imageUrl;
                }
            });
        } catch (err) {
            console.error("Image generation failed:", err);
            onStateChange(draft => {
                const collection = assetToUpdate.type === 'character' ? draft.assets.characters : draft.assets.scenes;
                const foundAsset = collection.find(a => a.id === assetToUpdate.id);
                if (foundAsset) {
                    foundAsset.generationError = err instanceof Error ? err.message : "Failed to generate image.";
                }
            });
        } finally {
            onStateChange(draft => {
                const collection = assetToUpdate.type === 'character' ? draft.assets.characters : draft.assets.scenes;
                const foundAsset = collection.find(a => a.id === assetToUpdate.id);
                if (foundAsset) {
                    foundAsset.isGeneratingImage = false;
                }
            });
        }
    };
    
    const handleGenerateSuggestions = async (suggestionType: 'backstory' | 'motivation') => {
        if (!asset || asset.type !== 'character') return;
        setIsSuggesting(true);
        setSuggestions(null);
        setSuggestionError(null);

        const prompt = `Generate 3 distinct one-paragraph ${suggestionType} ideas for a character named "${asset.name}". The character is described as: "${asset.description}". Each idea should have a short, catchy title.`;
        const schema = {
            type: Type.OBJECT,
            properties: {
                suggestions: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            content: { type: Type.STRING }
                        }
                    }
                }
            }
        };

        try {
            const result = await generateSuggestionsJSON(prompt, schema);
            setSuggestions(result.suggestions || []);
        } catch (error) {
            console.error("Suggestion generation failed:", error);
            setSuggestionError(error instanceof Error ? error.message : "Failed to get suggestions.");
        } finally {
            setIsSuggesting(false);
        }
    };
    
    const handleApplySuggestion = (content: string) => {
        if (!asset) return;
        onStateChange(draft => {
            const foundAsset = draft.assets.characters.find(a => a.id === asset.id);
            if (foundAsset) {
                foundAsset.description = foundAsset.description ? `${foundAsset.description}\n\n${content}` : content;
            }
        });
        setSuggestions(null);
    };

    const handleGenerateScript = async () => {
        if (assets.length === 0) return;
        setIsGeneratingScript(true);
        try {
            const scriptContent = await generateScriptFromContext(assets);
            const timestamp = Date.now();
            
            const newScript: ScriptAsset = {
                id: `script_${timestamp}`,
                type: 'script',
                name: `Scene with ${assets.map(a => a.name).join(', ')}`,
                description: `Script generated for assets: ${assets.map(a => a.id).join(', ')}`,
                content: scriptContent,
                timestamp,
            };

            onStateChange(draft => {
                // 1. Add the new script asset
                draft.assets.scripts.push(newScript);

                // 2. Find the nodes related to the selected assets
                const selectedAssetIds = assets.map(a => a.id);
                const sourceNodes = draft.workbench.nodes.filter(n => selectedAssetIds.includes(n.assetId));
                if (sourceNodes.length === 0) return; // Should not happen

                // 3. Calculate an average position for the new node
                const totalPos = sourceNodes.reduce((acc, node) => ({ x: acc.x + node.position.x, y: acc.y + node.position.y }), { x: 0, y: 0 });
                const avgPos = { x: totalPos.x / sourceNodes.length, y: totalPos.y / sourceNodes.length };
                
                // 4. Create and add the new node for the script
                const newNode: WorkbenchNode = {
                    id: `node_${timestamp}`,
                    assetId: newScript.id,
                    assetType: newScript.type,
                    position: { x: avgPos.x + 220, y: avgPos.y }, // Offset to the right
                };
                draft.workbench.nodes.push(newNode);

                // 5. Create and add edges to link the new script node to its sources
                const newEdges: WorkbenchEdge[] = sourceNodes.map(sourceNode => ({
                    id: `edge_${sourceNode.id}_${newNode.id}_${Date.now()}`,
                    sourceNodeId: sourceNode.id,
                    targetNodeId: newNode.id,
                }));
                draft.workbench.edges.push(...newEdges);
            });

        } catch (error) {
            console.error("Script generation failed:", error);
            // Optionally, set an error state to show in the UI
        } finally {
            setIsGeneratingScript(false);
        }
    };

    const handleReadAloud = (scriptAsset: ScriptAsset) => {
        if (currentlyPlayingScriptId === scriptAsset.id) {
            window.speechSynthesis.cancel();
            setCurrentlyPlayingScriptId(null);
            onStateChange(draft => {
                const script = draft.assets.scripts.find(s => s.id === scriptAsset.id);
                if (script) script.isPlayingAudio = false;
            });
            return;
        }

        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }

        const lines = scriptAsset.content.split('\n').filter(line => line.trim() !== '');
        const characterVoiceMap = new Map<string, SpeechSynthesisVoice>();
        let voiceIndex = 0;
        
        const utterances: SpeechSynthesisUtterance[] = [];

        lines.forEach(line => {
            const match = line.match(/^([A-Z\s]+(?:\(.*\))?):\s*(.*)$/);
            if (match) {
                const characterName = match[1].trim();
                const dialogue = match[2];

                if (!characterVoiceMap.has(characterName) && systemVoices.length > 0) {
                    characterVoiceMap.set(characterName, systemVoices[voiceIndex % systemVoices.length]);
                    voiceIndex++;
                }

                const utterance = new SpeechSynthesisUtterance(dialogue);
                const voice = characterVoiceMap.get(characterName);
                if (voice) {
                    utterance.voice = voice;
                }
                utterances.push(utterance);
            } else {
                 // It's a narration/action line, use default voice
                const utterance = new SpeechSynthesisUtterance(line);
                utterances.push(utterance);
            }
        });
        
        if (utterances.length === 0) return;

        let utteranceIndex = 0;
        const playNext = () => {
            if (utteranceIndex < utterances.length) {
                const currentUtterance = utterances[utteranceIndex];
                currentUtterance.onend = playNext;
                currentUtterance.onerror = (e) => {
                    console.error("Speech synthesis error", e);
                    playNext(); // try next line on error
                };
                window.speechSynthesis.speak(currentUtterance);
                utteranceIndex++;
            } else {
                setCurrentlyPlayingScriptId(null);
                onStateChange(draft => {
                    const script = draft.assets.scripts.find(s => s.id === scriptAsset.id);
                    if (script) script.isPlayingAudio = false;
                });
            }
        };
        
        onStateChange(draft => {
            draft.assets.scripts.forEach(s => { s.isPlayingAudio = false; });
            const script = draft.assets.scripts.find(s => s.id === scriptAsset.id);
            if (script) script.isPlayingAudio = true;
        });
        setCurrentlyPlayingScriptId(scriptAsset.id);
        playNext();
    };

    const renderMultiSelectActions = () => {
        const hasCharacter = assets.some(a => a.type === 'character');
        const hasScene = assets.some(a => a.type === 'scene');

        return (
            <div className="p-4 bg-gray-800/50 border-2 border-dashed border-gray-700 rounded-lg space-y-4">
                <h4 className="font-semibold text-gray-300">{assets.length} Assets Selected</h4>
                <ul className="text-xs text-gray-400 list-disc list-inside">
                    {assets.slice(0, 5).map(a => <li key={a.id} className="truncate">{a.name}</li>)}
                    {assets.length > 5 && <li>...and {assets.length - 5} more.</li>}
                </ul>
                {hasCharacter && hasScene && (
                    <ActionButton onClick={handleGenerateScript} disabled={isGeneratingScript}>
                        {isGeneratingScript ? <div className="w-5 h-5 border-2 border-t-white border-transparent rounded-full animate-spin"></div> : <PenSquare size={18} />}
                        {isGeneratingScript ? 'Writing...' : 'Write Script for Sequence'}
                    </ActionButton>
                )}
            </div>
        );
    };

    const renderAssetActions = () => {
        if (!asset) return null;
        
        const isPlayingThisScript = currentlyPlayingScriptId === asset.id;

        const commonActions = (
            <div className="space-y-4 pt-4 border-t border-gray-700/50">
                <h4 className="text-sm font-semibold text-gray-400">AI Actions</h4>
                {(asset.type === 'character' || asset.type === 'scene') && (
                     <ActionButton onClick={() => handleGenerateImage(asset)} disabled={asset.isGeneratingImage || !asset.visualPrompt?.trim()}>
                        {asset.isGeneratingImage ? <div className="w-5 h-5 border-2 border-t-white border-transparent rounded-full animate-spin"></div> : <Sparkles size={18} />}
                        {asset.isGeneratingImage ? 'Generating...' : 'Generate Image'}
                    </ActionButton>
                )}
                {asset.type === 'character' && (
                    <div className="grid grid-cols-2 gap-2">
                         <ActionButton onClick={() => handleGenerateSuggestions('backstory')} disabled={isSuggesting} className="!bg-cyan-600 hover:!bg-cyan-700">
                           <BrainCircuit size={18} /> Backstories
                        </ActionButton>
                         <ActionButton onClick={() => handleGenerateSuggestions('motivation')} disabled={isSuggesting} className="!bg-cyan-600 hover:!bg-cyan-700">
                           <BrainCircuit size={18} /> Motivations
                        </ActionButton>
                    </div>
                )}
                 {asset.type === 'script' && (
                    <ActionButton 
                        onClick={() => handleReadAloud(asset)} 
                        disabled={!asset.content.trim() || (window.speechSynthesis.speaking && !isPlayingThisScript)}
                        className={isPlayingThisScript ? '!bg-red-600 hover:!bg-red-700' : ''}
                    >
                        {isPlayingThisScript ? <StopCircle size={18} /> : <Play size={18} />}
                        {isPlayingThisScript ? 'Stop' : 'Read Aloud'}
                    </ActionButton>
                 )}
                 {isSuggesting && <div className="text-sm text-center text-gray-400 animate-pulse">Mirza is thinking...</div>}
                 {suggestionError && <p className="text-xs text-red-400 text-center">{suggestionError}</p>}
                 {suggestions && (
                    <div className="space-y-2">
                        {suggestions.map((s, i) => <SuggestionCard key={i} {...s} onApply={() => handleApplySuggestion(s.content)} />)}
                         <button onClick={() => setSuggestions(null)} className="text-xs text-gray-500 hover:underline w-full text-center mt-2">Clear suggestions</button>
                    </div>
                 )}
            </div>
        );

        return (
            <div className="space-y-4">
                <AssetEditor asset={asset} onStateChange={onStateChange} />
                {commonActions}
            </div>
        );
    };

    return (
        <div className="h-full flex flex-col gap-6 overflow-y-auto pr-2">
            <h2 className="text-xl text-cyan-400 font-bold flex items-center gap-2">
                <Bot size={24} />
                Mirza Assistant
            </h2>

            <div className="flex-grow">
                {assets.length > 1 ? renderMultiSelectActions() :
                 assets.length === 1 ? renderAssetActions() : (
                    <div className="text-center text-gray-500 h-full flex flex-col items-center justify-center p-4 bg-gray-800/20 border-2 border-dashed border-gray-700 rounded-lg">
                        <p className="font-semibold">Your AI Co-creator</p>
                        <p className="text-sm mt-1">Select an asset to see available actions.</p>
                    </div>
                )}
            </div>
        </div>
    );
};