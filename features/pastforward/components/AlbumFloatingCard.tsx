/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { motion } from 'framer-motion';
import { DraggableCardBody, DraggableCardContainer } from './ui/draggable-card';
import { Album } from '../../../types';
import { Trash2, Download, LoaderCircle } from 'lucide-react';
// FIX: Import the 'PanInfo' type from 'framer-motion' to resolve a type error in a drag handler.
import type { PanInfo } from 'framer-motion';

interface AlbumFloatingCardProps {
    album: Album;
    onToggleOpen: () => void;
    onDelete: () => void;
    onDownloadAlbum: () => void;
    isDownloading: boolean;
    onDragEnd: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
    dragConstraintsRef: React.RefObject<HTMLElement>;
}

export const AlbumFloatingCard: React.FC<AlbumFloatingCardProps> = ({ album, onToggleOpen, onDelete, onDownloadAlbum, isDownloading, onDragEnd, dragConstraintsRef }) => {
    
    return (
        <DraggableCardContainer>
            <DraggableCardBody
                dragConstraintsRef={dragConstraintsRef}
                onDragEnd={onDragEnd}
                onDoubleClick={onToggleOpen}
                style={{
                    x: album.position.x,
                    y: album.position.y,
                    zIndex: 10, // Ensure album cards are above photo cards
                }}
                className="w-80 h-40 p-4 rounded-lg shadow-2xl cursor-grab flex flex-col justify-between"
            >
                <div 
                    className="absolute inset-0 rounded-lg opacity-80"
                    style={{ backgroundColor: album.color }}
                />
                <div className="absolute inset-0 bg-black/20 rounded-lg"/>
                
                <div className="relative flex justify-between items-start">
                    <h2 className="font-permanent-marker text-3xl text-white break-words pr-8">
                        {album.title}
                    </h2>
                     <div className="flex items-center gap-1">
                        {isDownloading ? (
                            <div className="p-1 text-white/80">
                                <LoaderCircle size={16} className="animate-spin" />
                            </div>
                        ) : (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDownloadAlbum();
                                }}
                                className="p-1 text-white/50 hover:text-white hover:bg-black/30 rounded-full transition-colors"
                                title="Download Album Page"
                            >
                                <Download size={16} />
                            </button>
                        )}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete();
                            }}
                            className="p-1 text-white/50 hover:text-white hover:bg-black/30 rounded-full transition-colors"
                            title="Delete Album"
                        >
                            <Trash2 size={16} />
                        </button>
                     </div>
                </div>
                <div className="relative text-right">
                    <p className="font-mono text-sm text-white/70">
                        {album.cards.length} cards | {album.isOpen ? "Open" : "Closed"}
                    </p>
                     <p className="font-mono text-xs text-white/50">
                        Double-click to {album.isOpen ? "close" : "open"}
                    </p>
                </div>
            </DraggableCardBody>
        </DraggableCardContainer>
    );
};
