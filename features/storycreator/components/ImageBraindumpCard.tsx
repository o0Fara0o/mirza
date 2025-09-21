import React, { useState, useEffect } from 'react';
import { ImageBraindumpItem, SeparationSuggestion, StoryCharacter, StoryObject } from '../../../types';
import { ProjectState } from '../../../hooks/useProjectPersistence';
import { describeImageForStory, proposeSeparationPlan, editImage } from '../../../services/geminiService';
import { Bot, Sparkles, Check, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface ImageBraindumpCardProps {
    image: ImageBraindumpItem;
    onUpdate: (id: string, updates: Partial<ImageBraindumpItem>) => void;
    setStoryState: (updater: (draft: ProjectState['storyState']) => void) => void;
}

export const ImageBraindumpCard: React.FC<ImageBraindumpCardProps> = ({ image, onUpdate, setStoryState }) => {
    const [isFlipped, setIsFlipped] = useState(false);
    const [isExtracting, setIsExtracting] = useState(false);
    const [selectedSuggestions, setSelectedSuggestions] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (!image.description && !image.isGeneratingDescription) {
            onUpdate(image.id, { isGeneratingDescription: true });
            describeImageForStory(image.dataUrl.split(',')[1], image.mimeType)
                .then(desc => onUpdate(image.id, { description: desc, isGeneratingDescription: false }))
                .catch(() => onUpdate(image.id, { description: 'Failed to get description.', isGeneratingDescription: false }));
        }
    }, [image.id, image.description, image.isGeneratingDescription, image.dataUrl, image.mimeType, onUpdate]);

    const handleAnalyze = () => {
        onUpdate(image.id, { separationPlan: { suggestions: [], isPending: true, error: null } });
        proposeSeparationPlan(image.dataUrl.split(',')[1], image.mimeType)
            .then(suggestions => {
                onUpdate(image.id, { separationPlan: { suggestions, isPending: false, error: null } });
                // Pre-select all suggestions
                const initialSelection = suggestions.reduce((acc, sugg) => ({ ...acc, [sugg.id]: true }), {});
                setSelectedSuggestions(initialSelection);
            })
            .catch(err => {
                const error = err instanceof Error ? err.message : 'Failed to generate plan.';
                onUpdate(image.id, { separationPlan: { suggestions: [], isPending: false, error } });
            });
    };

    const handleExtractAssets = async () => {
        if (!image.separationPlan) return;
        setIsExtracting(true);

        const suggestionsToExtract = image.separationPlan.suggestions.filter(s => selectedSuggestions[s.id]);
        if (suggestionsToExtract.length === 0) {
            setIsExtracting(false);
            return;
        }

        const extractionPromises = suggestionsToExtract.map(async (suggestion) => {
            const extractionPrompt = `Isolate the ${suggestion.type} named "${suggestion.name}" from the image. Place it on a neutral, plain white background. Ensure the style is identical to the original image.`;
            const { editedImage } = await editImage(extractionPrompt, image.dataUrl.split(',')[1], image.mimeType);
            return { ...suggestion, imageUrl: editedImage };
        });

        const extractedAssets = await Promise.all(extractionPromises);

        const newCharacters: StoryCharacter[] = [];
        const newObjects: StoryObject[] = [];

        extractedAssets.forEach(asset => {
            if (asset.imageUrl) {
                const commonProps = {
                    id: `${asset.type.slice(0, 4)}_${Date.now()}_${asset.name.replace(/\s+/g, '')}`,
                    name: asset.name,
                    description: asset.description,
                    visualPrompt: `A portrait of ${asset.name}, ${asset.description}, in the style of the original story image.`,
                    imageUrl: asset.imageUrl,
                    isGeneratingImage: false,
                    generationError: null,
                };
                if (asset.type === 'character') {
                    newCharacters.push(commonProps);
                } else {
                    newObjects.push(commonProps);
                }
            }
        });

        setStoryState(draft => {
            draft.characters.push(...newCharacters);
            draft.objects.push(...newObjects);
        });

        setIsExtracting(false);
        onUpdate(image.id, { separationPlan: null }); // Clear plan after extraction
    };

    const plan = image.separationPlan;

    return (
        <div className="w-full h-full [perspective:1000px]">
            <motion.div
                className="relative w-full h-full [transform-style:preserve-3d]"
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.5 }}
            >
                {/* Front */}
                <div className="absolute w-full h-full [backface-visibility:hidden] bg-gray-900 rounded-lg overflow-hidden group cursor-pointer border border-gray-700 hover:border-purple-500">
                    <img src={image.dataUrl} alt={image.filename} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-3">
                        <h4 className="font-semibold text-white text-sm">{image.filename}</h4>
                    </div>
                    <button onClick={() => setIsFlipped(true)} className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full text-xs">Info</button>
                </div>

                {/* Back */}
                <div className="absolute w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] bg-gray-800 rounded-lg border border-purple-500 flex flex-col p-3 overflow-y-auto">
                    <div className="flex justify-between items-start">
                        <h4 className="font-semibold text-purple-300 text-sm mb-2">Details & Actions</h4>
                        <button onClick={() => setIsFlipped(false)} className="text-gray-500 text-xs">Close</button>
                    </div>
                    {image.isGeneratingDescription 
                        ? <p className="text-sm text-gray-500 animate-pulse">Generating description...</p>
                        : <p className="text-xs text-gray-400 mb-3 flex-grow overflow-y-auto">{image.description}</p>
                    }
                    
                    {!plan && <button onClick={handleAnalyze} className="w-full mt-auto flex items-center justify-center gap-2 py-2 text-sm bg-purple-600 rounded-md hover:bg-purple-700"><Bot size={16}/>Analyze for Assets</button>}
                    
                    {plan && (
                        <div className="mt-auto space-y-2">
                            {plan.isPending && <p className="text-sm text-gray-500 animate-pulse text-center">Proposing separation plan...</p>}
                            {plan.error && <p className="text-sm text-red-400 text-center">{plan.error}</p>}
                            {plan.suggestions.length > 0 && (
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-gray-300">Extraction Plan:</p>
                                    {plan.suggestions.map(sugg => (
                                        <label key={sugg.id} className="flex items-center gap-2 p-1.5 bg-gray-900/50 rounded-md cursor-pointer hover:bg-gray-700/50">
                                            <input type="checkbox" checked={!!selectedSuggestions[sugg.id]} onChange={() => setSelectedSuggestions(s => ({...s, [sugg.id]: !s[sugg.id]}))} className="form-checkbox h-4 w-4 bg-gray-700 border-gray-600 text-purple-500 rounded focus:ring-purple-600" />
                                            <span className="text-xs text-gray-400"><span className="font-semibold text-gray-200">{sugg.name}</span> ({sugg.type})</span>
                                        </label>
                                    ))}
                                    <button onClick={handleExtractAssets} disabled={isExtracting} className="w-full mt-2 flex items-center justify-center gap-2 py-2 text-sm bg-green-600 rounded-md hover:bg-green-700 disabled:bg-gray-600">
                                        {isExtracting ? <div className="w-4 h-4 border-2 border-t-white border-transparent rounded-full animate-spin"/> : <Sparkles size={16}/>}
                                        Extract Selected
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
};
