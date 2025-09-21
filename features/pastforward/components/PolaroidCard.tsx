/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';
import { RefreshCw, Download, User, Image as ImageIcon } from 'lucide-react';

type ImageStatus = 'pending' | 'done' | 'error';

export interface PolaroidCardProps {
    isFlipped: boolean;
    onFlip: () => void;
    imageUrl?: string;
    prompt: string;
    caption: string;
    status: ImageStatus;
    error?: string;
    onRegenerate: (caption: string) => void;
    onDownload: () => void;
    onSendToStory: (target: 'character' | 'scene') => void;
    borderColor?: string;
}

const LoadingSpinner = () => (
    <div className="flex items-center justify-center h-full">
        <svg className="animate-spin h-8 w-8 text-neutral-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    </div>
);

const ErrorDisplay = () => (
    <div className="flex items-center justify-center h-full">
         <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    </div>
);

const PolaroidCard: React.FC<PolaroidCardProps> = ({ 
    isFlipped,
    onFlip,
    imageUrl, 
    prompt,
    caption, 
    status, 
    onRegenerate,
    onDownload,
    onSendToStory,
    borderColor = '#FFFFFF'
}) => {
    
    const cardVariants = {
        front: { rotateY: 0 },
        back: { rotateY: 180 },
    };

    const cardContent = (isFront: boolean) => (
        <div className={cn(
            "absolute inset-0 w-full h-full bg-neutral-100 p-4 pb-16 flex flex-col rounded-md shadow-lg [backface-visibility:hidden] border-4",
            !isFront && "[transform:rotateY(180deg)]"
        )} style={{ borderColor: isFront ? borderColor : '#FFFFFF' }}>
            {isFront ? (
                <>
                    <div className="w-full bg-neutral-900 shadow-inner flex-grow relative overflow-hidden group">
                        {status === 'pending' && <LoadingSpinner />}
                        {status === 'error' && <ErrorDisplay />}
                        {status === 'done' && imageUrl && (
                            <>
                                <img
                                    src={imageUrl}
                                    alt={caption}
                                    className="w-full h-full object-cover"
                                />
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation(); // prevent flipping
                                        onDownload();
                                    }}
                                    className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
                                    title="Download Image"
                                >
                                    <Download size={16} />
                                </button>
                            </>
                        )}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 text-center px-2">
                        <p className="font-permanent-marker text-lg truncate text-black">
                            {caption}
                        </p>
                    </div>
                </>
            ) : (
                <div className="flex flex-col h-full justify-between items-center text-black">
                    <div className="flex flex-col h-full w-full">
                        <h3 className="font-permanent-marker text-lg text-center">Generation Prompt</h3>
                        <p className="text-xs text-center text-neutral-700 font-mono flex-grow overflow-y-auto my-2 px-1">
                            {prompt}
                        </p>
                        <button 
                            onClick={(e) => {
                                e.stopPropagation(); // prevent flipping back
                                onRegenerate(caption);
                            }}
                            className="flex items-center justify-center gap-2 text-sm font-permanent-marker bg-yellow-400 text-black py-2 px-4 rounded-sm transform transition-transform duration-200 hover:scale-105"
                        >
                        <RefreshCw size={14} /> Regenerate
                        </button>
                    </div>
                    <div className="border-t border-neutral-300 w-full pt-2 mt-2">
                        <h4 className="text-xs font-bold text-neutral-600 mb-1 text-center">Send to Story as:</h4>
                        <div className="flex justify-center gap-2">
                            <button
                                onClick={(e) => { e.stopPropagation(); onSendToStory('character'); }}
                                disabled={status !== 'done'}
                                className="flex items-center gap-1.5 text-xs font-permanent-marker bg-blue-500 text-white py-1 px-3 rounded-sm transform transition-transform duration-200 hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                                <User size={12} /> Character
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); onSendToStory('scene'); }}
                                disabled={status !== 'done'}
                                className="flex items-center gap-1.5 text-xs font-permanent-marker bg-green-500 text-white py-1 px-3 rounded-sm transform transition-transform duration-200 hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                            <ImageIcon size={12} /> Scene
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <motion.div
            className="w-80 h-[26rem] cursor-pointer"
            // FIX: Replace deprecated 'onTap' with 'onClick' for the card flip interaction.
            onClick={onFlip}
            variants={cardVariants}
            animate={isFlipped ? 'back' : 'front'}
            transition={{ duration: 0.6 }}
            style={{ transformStyle: "preserve-3d" }}
        >
           {cardContent(true)}
           {cardContent(false)}
        </motion.div>
    );
};

export default PolaroidCard;
