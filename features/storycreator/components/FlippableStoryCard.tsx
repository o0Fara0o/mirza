import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { StoryScene } from '../../../types';
import { Download, Play, Pause, X, RefreshCw, Edit3 } from 'lucide-react';

const placeholderImageUrl = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Cdefs%3E%3Cpattern id='p' width='10' height='10' patternUnits='userSpaceOnUse'%3E%3Cpath d='M0 5h10M5 0v10' stroke-width='1' stroke='rgba(255,255,255,0.05)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='160' height='90' fill='%23374151'/%3E%3Crect width='160' height='90' fill='url(%23p)'/%3E%3C/svg%3E";

interface FlippableStoryCardProps {
    scene: StoryScene;
    sceneNumber: number;
    isFlipped: boolean;
    onFlip: (e: React.MouseEvent) => void;
    onUpdate: (id: string, updates: Partial<StoryScene>) => void;
    onRegenerateImage: (id: string, newPrompt: string) => void;
    onDelete: (id: string) => void;
    onStartEditingImage: (id: string, imageUrl: string) => void;
    isPlaying: boolean;
    onPlayAudio: (sceneId: string) => void;
}

export const FlippableStoryCard: React.FC<FlippableStoryCardProps> = ({ 
    scene, 
    sceneNumber, 
    isFlipped, 
    onFlip, 
    onUpdate, 
    onRegenerateImage, 
    onDelete,
    onStartEditingImage,
    isPlaying,
    onPlayAudio,
}) => {
    const [editedVisualPrompt, setEditedVisualPrompt] = useState(scene.visualPrompt);
    const [editedDescription, setEditedDescription] = useState(scene.description);
    const [activeTab, setActiveTab] = useState<'narration' | 'prompt'>('narration');
    const prevIsFlippedRef = useRef(isFlipped);

    // This effect handles saving the text content when the card is flipped from back to front.
    useEffect(() => {
        const wasFlipped = prevIsFlippedRef.current;
        if (wasFlipped && !isFlipped) {
            // Card was just flipped from back to front. Save if changed.
            if (editedVisualPrompt !== scene.visualPrompt || editedDescription !== scene.description) {
                onUpdate(scene.id, {
                    visualPrompt: editedVisualPrompt,
                    description: editedDescription,
                });
            }
        }
        // Update the ref for the next render.
        prevIsFlippedRef.current = isFlipped;
    }, [isFlipped, editedVisualPrompt, editedDescription, scene.visualPrompt, scene.description, onUpdate, scene.id]);

    // This effect resets local state if the card is flipped back OR if the source data changes
    useEffect(() => {
        if (!isFlipped) {
            setEditedVisualPrompt(scene.visualPrompt);
            setEditedDescription(scene.description);
            setActiveTab('narration');
        }
    }, [isFlipped, scene.visualPrompt, scene.description]);

    const handleRegenerate = (e: React.MouseEvent) => {
        e.stopPropagation();
        onRegenerateImage(scene.id, editedVisualPrompt);
    };
    
    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(scene.id);
    };

    const handlePlayToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        onPlayAudio(scene.id);
    };
    
    const cardVariants = {
        flipped: { rotateY: 180 },
        unflipped: { rotateY: 0 },
    };

    return (
        <div className="w-full aspect-video [perspective:1000px]">
            <motion.div
                className="relative w-full h-full [transform-style:preserve-3d]"
                initial="unflipped"
                animate={isFlipped ? 'flipped' : 'unflipped'}
                variants={cardVariants}
                transition={{ duration: 0.6, ease: "easeInOut" }}
                onClick={onFlip}
            >
                {/* Front */}
                <div 
                    className="absolute w-full h-full [backface-visibility:hidden] bg-gray-900 rounded-lg overflow-hidden group cursor-pointer border-2 border-gray-800 hover:border-purple-500 transition-colors flex flex-col"
                >
                    <div className="flex-grow relative">
                        {scene.isGeneratingImage ? (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-400 bg-gray-900">
                                <div className="w-8 h-8 border-4 border-t-purple-400 border-gray-700 rounded-full animate-spin"></div>
                                <span className="text-xs">Generating...</span>
                            </div>
                        ) : scene.generationError ? (
                            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-red-400 bg-red-900/50">
                                <h4 className="text-lg font-bold">Image Generation Failed</h4>
                                <p className="text-sm mt-2 text-center">{scene.generationError}</p>
                                <p className="text-xs mt-4 text-gray-400">Try editing the Visual Prompt on the back of this card and regenerating.</p>
                            </div>
                        ) : (
                            <img
                                src={scene.imageUrl || placeholderImageUrl}
                                alt={`Scene ${sceneNumber}`}
                                className="w-full h-full object-cover"
                            />
                        )}
                        
                        {/* Overlay with icons (visible on hover) */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="absolute top-2 left-2 px-3 py-1 bg-black/60 text-white font-bold rounded-full text-sm">
                                Scene {sceneNumber}
                            </div>
                            
                            {scene.imageUrl && (
                                <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onStartEditingImage(scene.id, scene.imageUrl!);
                                        }}
                                        className="p-2 bg-black/50 text-white/70 rounded-full hover:bg-blue-500 hover:text-white transition-colors"
                                        title="Edit in Pixshop"
                                    >
                                        <Edit3 size={16} />
                                    </button>
                                    <a
                                        href={scene.imageUrl}
                                        download={`scene_${sceneNumber}.png`}
                                        onClick={(e) => e.stopPropagation()}
                                        className="p-2 bg-black/50 text-white/70 rounded-full hover:bg-green-500 hover:text-white transition-colors block"
                                        title="Download Image"
                                    >
                                        <Download size={16} />
                                    </a>
                                </div>
                            )}
                            
                            {/* Bottom-left: Play/Pause */}
                            <button
                                onClick={handlePlayToggle}
                                disabled={!scene.description.trim()}
                                className="absolute bottom-2 left-2 p-2 bg-black/50 text-white/70 rounded-full hover:bg-purple-500 hover:text-white disabled:opacity-50"
                                title={isPlaying ? "Pause Narration" : "Play Narration"}
                            >
                                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                            </button>

                            {/* Bottom-right: Audio Download (disabled) */}
                            <button
                                onClick={(e) => e.stopPropagation()}
                                disabled
                                className="absolute bottom-2 right-2 p-2 bg-black/50 text-white/70 rounded-full opacity-50 cursor-not-allowed"
                                title="Audio download not available for browser TTS"
                            >
                                <Download size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Back */}
                <div className="absolute w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] bg-gray-800 rounded-lg border-2 border-purple-500 overflow-hidden flex flex-col cursor-default">
                    {/* Delete button */}
                    <button
                        onClick={handleDelete}
                        className="absolute top-1 right-1 p-1 text-gray-500 hover:text-red-500 z-10"
                        title="Delete Scene"
                    >
                        <X size={18} />
                    </button>
                    <div className="flex-shrink-0 flex bg-gray-900/50">
                        <button
                            onClick={(e) => { e.stopPropagation(); setActiveTab('narration'); }}
                            className={`flex-1 p-2 text-sm font-semibold text-center transition-colors ${activeTab === 'narration' ? 'bg-gray-800 text-purple-300' : 'text-gray-400 hover:bg-gray-700'}`}
                        >
                            Narration
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); setActiveTab('prompt'); }}
                            className={`flex-1 p-2 text-sm font-semibold text-center transition-colors ${activeTab === 'prompt' ? 'bg-gray-800 text-purple-300' : 'text-gray-400 hover:bg-gray-700'}`}
                        >
                            Visual Prompt
                        </button>
                    </div>

                    <div className="p-3 flex-grow flex flex-col overflow-y-auto">
                        {activeTab === 'narration' && (
                             <textarea
                                value={editedDescription}
                                onChange={(e) => setEditedDescription(e.target.value)}
                                onClick={e => e.stopPropagation()}
                                className="w-full h-full bg-gray-900/50 p-2 text-sm text-gray-200 rounded resize-none focus:outline-none focus:ring-1 focus:ring-purple-400"
                                placeholder="Write the narration for this scene..."
                            />
                        )}
                         {activeTab === 'prompt' && (
                            <div className="flex flex-col h-full gap-2">
                                <textarea
                                    value={editedVisualPrompt}
                                    onChange={(e) => setEditedVisualPrompt(e.target.value)}
                                    onClick={e => e.stopPropagation()}
                                    className="w-full flex-grow bg-gray-900/50 p-2 text-xs text-gray-300 rounded resize-none focus:outline-none focus:ring-1 focus:ring-purple-400"
                                    placeholder="Describe the image..."
                                />
                                <button
                                    onClick={handleRegenerate}
                                    disabled={!editedVisualPrompt.trim() || scene.isGeneratingImage}
                                    className="self-end flex items-center justify-center gap-2 px-3 py-1.5 text-xs bg-gray-700 hover:bg-green-600 disabled:bg-gray-600 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors rounded-md"
                                >
                                    {scene.isGeneratingImage ? <div className="w-4 h-4 border-2 border-t-white border-transparent rounded-full animate-spin"></div> : <RefreshCw size={14} />}
                                    Regenerate
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};