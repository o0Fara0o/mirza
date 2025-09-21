import React, { useState, useCallback, useEffect } from 'react';
import { ProjectState } from '../../hooks/useProjectPersistence';
import { ImageEditorInput } from '../../components/ImageEditorInput';
import { ImageEditorPreview } from '../../components/ImageEditorPreview';
import { readFileAsDataURL, editImage, generateImage, generateCompositeImage, dataUrlToFile } from '../../services/geminiService';

interface FusionProps {
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

export const Fusion: React.FC<FusionProps> = ({ project, onStateChange }) => {
    // FIX: Add a fallback for fusionInitialPrompt in case it's undefined.
    const [imagePrompt, setImagePrompt] = useState(project.fusionInitialPrompt || '');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isAwaitingPlacement, setIsAwaitingPlacement] = useState(false);

    useEffect(() => {
        // This effect consumes the initial prompt passed from another tab
        if (project.fusionInitialPrompt) {
            setImagePrompt(project.fusionInitialPrompt);
            onStateChange(draft => { draft.fusionInitialPrompt = ''; }); // consume it
        }
    }, [project.fusionInitialPrompt, onStateChange]);

    const handleNewImage = useCallback(async (file: File) => {
        try {
            const dataUrl = await readFileAsDataURL(file);
            onStateChange(draft => {
                draft.objectImageUrl = dataUrl;
                if (!draft.objectHistory.includes(dataUrl)) {
                    if (draft.objectHistory.length >= 10) {
                        draft.objectHistory.shift();
                    }
                    draft.objectHistory.push(dataUrl);
                }
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to read file.');
        }
    }, [onStateChange]);

    const handleClearImage = useCallback(() => {
        onStateChange(draft => {
            draft.objectImageUrl = null;
        });
    }, [onStateChange]);

    const handleObjectSubmit = useCallback(async (prompt: string) => {
        setIsLoading(true);
        setError(null);

        if (!prompt.trim() && !project.objectImageUrl) {
            setError("A prompt or an image is required to generate or edit.");
            setIsLoading(false);
            return;
        }

        try {
            let resultImageUrl: string | null = null;
            
            // Case 1: Editing an existing image
            if (project.objectImageUrl) {
                const base64Image = project.objectImageUrl!.split(',')[1];
                const mimeMatch = project.objectImageUrl!.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/);
                if (!mimeMatch) throw new Error("Could not determine MIME type from the existing image.");
                
                const result = await editImage(prompt, base64Image, mimeMatch[1], project.imageSystemPrompt);
                
                if (result.editedImage) {
                    resultImageUrl = result.editedImage;
                } else if (result.responseText) {
                    throw new Error(`Model response: ${result.responseText}`);
                }
            } 
            // Case 2: Generating a new image from only a prompt
            else {
                resultImageUrl = await generateImage(prompt);
            }

            // If we have a result, update the project state
            if (resultImageUrl) {
                onStateChange(draft => {
                    draft.objectImageUrl = resultImageUrl;
                    draft.fusionResultUrl = resultImageUrl;
                    // Add to history if not already there, keeping it at a max of 10 items
                     if (!draft.objectHistory.includes(resultImageUrl!)) {
                        if (draft.objectHistory.length >= 10) {
                            draft.objectHistory.shift();
                        }
                        draft.objectHistory.push(resultImageUrl!);
                    }
                });
            } else {
                 throw new Error("The model did not return a valid image.");
            }

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    }, [project.objectImageUrl, project.imageSystemPrompt, onStateChange]);
    
    const handlePlacement = useCallback(async (coords: { xPercent: number, yPercent: number }) => {
        if (!project.sceneImageUrl || !project.objectImageUrl) {
            setError("Both a scene and an object image are required for fusion.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setIsAwaitingPlacement(false);

        try {
            const sceneFile = await dataUrlToFile(project.sceneImageUrl, 'scene.png');
            const objectFile = await dataUrlToFile(project.objectImageUrl, 'object.png');
            
            const previousSceneUrl = project.sceneImageUrl;

            const resultUrl = await generateCompositeImage(objectFile, sceneFile, coords, imagePrompt);
            
            onStateChange(draft => {
                draft.sceneImageUrl = resultUrl;
                draft.fusionResultUrl = resultUrl;
                // Add the *previous* scene to the history for reuse.
                if (draft.objectHistory.length >= 10) {
                    draft.objectHistory.shift();
                }
                draft.objectHistory.push(previousSceneUrl);
            });
            setImagePrompt('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred during fusion.');
        } finally {
            setIsLoading(false);
        }
    }, [project.sceneImageUrl, project.objectImageUrl, onStateChange, imagePrompt]);

    const handleObjectDrop = useCallback(async (file: File) => {
        handleNewImage(file);
    }, [handleNewImage]);
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full p-4 border border-gray-800 rounded-lg bg-gray-900/50 overflow-y-auto">
            <div className="flex flex-col gap-6">
                <ImageEditorInput
                    onSubmit={handleObjectSubmit}
                    disabled={isLoading}
                    prompt={imagePrompt}
                    onPromptChange={setImagePrompt}
                    imagePreviewUrl={project.objectImageUrl}
                    onImageFileChange={handleNewImage}
                    onClearImage={handleClearImage}
                    title="gemini-2.5-flash-image-preview"
                    subtitle="Image Generation & Fusion"
                    systemPrompt={project.imageSystemPrompt || ''}
                    onSystemPromptChange={(prompt) => onStateChange(draft => { draft.imageSystemPrompt = prompt; })}
                />
            </div>
            <div className="flex flex-col">
                 <ImageEditorPreview
                    sceneUrl={project.sceneImageUrl}
                    objectUrl={project.objectImageUrl}
                    objectHistory={project.objectHistory}
                    fusionResultUrl={project.fusionResultUrl}
                    pixshopResultUrl={project.pixshopResultUrl}
                    error={error}
                    isLoading={isLoading}
                    isAwaitingPlacement={isAwaitingPlacement}
                    onInitiateFusion={() => setIsAwaitingPlacement(true)}
                    onPlacement={handlePlacement}
                    onCancelPlacement={() => setIsAwaitingPlacement(false)}
                    onSetObjectAsScene={() => onStateChange(draft => { draft.sceneImageUrl = draft.objectImageUrl; })}
                    onObjectDrop={handleObjectDrop}
                    onSetSceneFromUrl={(url) => onStateChange(draft => { draft.sceneImageUrl = url; })}
                    onSetObjectFromUrl={(url) => onStateChange(draft => { draft.objectImageUrl = url; })}
                    // FIX: Pass empty functions for onEditScene and onEditObject to satisfy the component's required props, as the Fusion component does not implement the editing functionality.
                    onEditScene={() => {}}
                    onEditObject={() => {}}
                />
            </div>
        </div>
    );
};
