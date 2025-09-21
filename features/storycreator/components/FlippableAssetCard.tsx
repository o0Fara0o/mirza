import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { StoryCharacter, StoryScene } from '../../../types';
import { Edit3, Trash2, RefreshCw } from 'lucide-react';

const placeholderImageUrl = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Cdefs%3E%3Cpattern id='p' width='10' height='10' patternUnits='userSpaceOnUse'%3E%3Cpath d='M0 5h10M5 0v10' stroke-width='1' stroke='rgba(255,255,255,0.05)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='160' height='90' fill='%23374151'/%3E%3Crect width='160' height='90' fill='url(%23p)'/%3E%3C/svg%3E";

type Asset = StoryCharacter | (StoryScene & { name: string });

interface FlippableAssetCardProps {
    asset: Asset;
    isFlipped: boolean;
    onFlip: (e: React.MouseEvent) => void;
    onUpdatePrompt: (newPrompt: string) => void;
    onRegenerate: (newPrompt: string) => void;
    onSendToPixshop: () => void;
    onDelete: () => void;
}

export const FlippableAssetCard: React.FC<FlippableAssetCardProps> = ({ asset, isFlipped, onFlip, onUpdatePrompt, onRegenerate, onSendToPixshop, onDelete }) => {
    const [prompt, setPrompt] = useState(asset.visualPrompt);
    const prevIsFlippedRef = useRef(isFlipped);

    // Auto-save when flipping from back to front
    useEffect(() => {
        const wasFlipped = prevIsFlippedRef.current;
        if (wasFlipped && !isFlipped) {
            if (prompt !== asset.visualPrompt) {
                onUpdatePrompt(prompt);
            }
        }
        prevIsFlippedRef.current = isFlipped;
    }, [isFlipped, prompt, asset.visualPrompt, onUpdatePrompt]);
    
    // Reset local prompt state if the card is flipped back or the source prompt changes
    useEffect(() => {
        if (!isFlipped) {
            setPrompt(asset.visualPrompt);
        }
    }, [isFlipped, asset.visualPrompt]);

    const handleRegenerate = (e: React.MouseEvent) => {
        e.stopPropagation();
        onRegenerate(prompt);
    };

    const handlePixshopClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onSendToPixshop();
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete();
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
                transition={{ duration: 0.5, ease: "easeInOut" }}
                onClick={(e) => onFlip(e)}
            >
                {/* Front */}
                <div className="absolute w-full h-full [backface-visibility:hidden] bg-gray-900 rounded-lg overflow-hidden group cursor-pointer border-2 border-transparent hover:border-purple-500 transition-colors">
                    {asset.isGeneratingImage ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-400 bg-gray-900">
                             <div className="w-8 h-8 border-4 border-t-purple-400 border-gray-700 rounded-full animate-spin"></div>
                             <span className="text-xs">Generating...</span>
                        </div>
                    ) : asset.generationError ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-red-400 bg-red-900/50">
                            <p className="text-xs text-center font-semibold">Generation Failed</p>
                            <p className="text-[10px] text-center mt-1 opacity-80">{asset.generationError}</p>
                        </div>
                    ) : (
                        <img
                            src={asset.imageUrl || placeholderImageUrl}
                            alt={asset.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center p-2">
                         <h4 className="text-white text-center font-bold text-sm drop-shadow-md">{asset.name}</h4>
                    </div>
                    <button
                        onClick={handleDelete}
                        className="absolute top-1 right-1 p-1 bg-black/50 text-white/70 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                        title={`Delete ${asset.name}`}
                    >
                        <Trash2 size={14} />
                    </button>
                </div>

                {/* Back */}
                <div className="absolute w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] bg-gray-800 rounded-lg border-2 border-purple-500 overflow-hidden flex flex-col cursor-default">
                    <h4 className="p-2 text-center text-sm font-semibold bg-gray-900/50 text-purple-300 flex-shrink-0">Visual Prompt</h4>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onClick={e => e.stopPropagation()} // Prevent card from flipping back when clicking textarea
                        className="w-full h-full flex-grow p-2 bg-transparent text-xs text-gray-300 resize-none focus:outline-none focus:ring-1 focus:ring-purple-400"
                        placeholder="Describe the image..."
                    />
                    <div className="flex-shrink-0 grid grid-cols-2 gap-px bg-gray-700">
                        <button
                            onClick={handlePixshopClick}
                            disabled={!asset.imageUrl}
                            className="flex items-center justify-center gap-2 p-2 text-sm bg-gray-800 hover:bg-blue-600 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
                        >
                            <Edit3 size={14} /> Pixshop
                        </button>
                        <button
                            onClick={handleRegenerate}
                            disabled={!prompt.trim() || asset.isGeneratingImage}
                            className="flex items-center justify-center gap-2 p-2 text-sm bg-gray-800 hover:bg-green-600 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
                        >
                            {asset.isGeneratingImage ? (
                                <div className="w-4 h-4 border-2 border-t-white border-transparent rounded-full animate-spin"></div>
                            ) : (
                                <RefreshCw size={14} />
                            )}
                            Regen
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};