import React, { useState, useRef } from 'react';
import { UseAsOriginalIcon, PenToolIcon } from './icons';

const placeholderImageUrl = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Cdefs%3E%3Cpattern id='p' width='10' height='10' patternUnits='userSpaceOnUse'%3E%3Cpath d='M0 5h10M5 0v10' stroke-width='1' stroke='rgba(255,255,255,0.05)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='160' height='90' fill='%23374151'/%3E%3Crect width='160' height='90' fill='url(%23p)'/%3E%3C/svg%3E";

interface ImageEditorPreviewProps {
    sceneUrl: string | null;
    objectUrl: string | null;
    objectHistory: string[];
    fusionResultUrl: string | null;
    pixshopResultUrl: string | null;
    error: string | null;
    isLoading: boolean;
    isAwaitingPlacement: boolean;
    onInitiateFusion: () => void;
    onPlacement: (coords: { xPercent: number; yPercent: number; }) => void;
    onCancelPlacement: () => void;
    onSetObjectAsScene: () => void;
    onObjectDrop: (file: File) => void;
    onSetSceneFromUrl: (url: string) => void;
    onSetObjectFromUrl: (url: string) => void;
    onEditScene: () => void;
    onEditObject: () => void;
}

const LoadingIndicator: React.FC = () => (
  <div className="flex items-center space-x-2">
    <span className="text-gray-400">processing</span>
    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0s' }}></div>
    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
  </div>
);

// Helper function to calculate the rendered image dimensions and offset due to 'object-contain'
const getRenderedImageRect = (imageEl: HTMLImageElement | null) => {
    if (!imageEl || imageEl.naturalWidth === 0) {
        return { renderedWidth: 0, renderedHeight: 0, offsetX: 0, offsetY: 0 };
    }

    const { naturalWidth, naturalHeight, clientWidth, clientHeight } = imageEl;
    const imageAspectRatio = naturalWidth / naturalHeight;
    const containerAspectRatio = clientWidth / clientHeight;

    let renderedWidth, renderedHeight, offsetX, offsetY;

    if (imageAspectRatio > containerAspectRatio) {
        // Limited by width, letterboxed vertically
        renderedWidth = clientWidth;
        renderedHeight = clientWidth / imageAspectRatio;
        offsetX = 0;
        offsetY = (clientHeight - renderedHeight) / 2;
    } else {
        // Limited by height, letterboxed horizontally
        renderedHeight = clientHeight;
        renderedWidth = clientHeight * imageAspectRatio;
        offsetX = (clientWidth - renderedWidth) / 2;
        offsetY = 0;
    }

    return { renderedWidth, renderedHeight, offsetX, offsetY };
};


const PlacementOverlay: React.FC<{ onCancel: () => void }> = ({ onCancel }) => (
    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4 rounded-lg z-10">
        <p className="text-purple-300 font-semibold">Fusion Mode</p>
        <p className="text-sm text-gray-300 mt-1">Click on the image to place the object.</p>
        <button 
            onClick={(e) => { e.stopPropagation(); onCancel(); }}
            className="mt-3 text-xs text-red-400 hover:underline"
        >
            Cancel
        </button>
    </div>
);

const PreviewBox: React.FC<{
    title: string;
    imageUrl: string | null;
    placeholder: string;
    error?: string | null;
    isLoading?: boolean;
    isDraggable?: boolean;
    isDropTarget?: boolean;
    isAwaitingPlacement?: boolean;
    onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
    onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void;
    onDragLeave?: (e: React.DragEvent<HTMLDivElement>) => void;
    onDrop?: (e: React.DragEvent<HTMLDivElement>) => void;
    onClick?: (e: React.MouseEvent<HTMLDivElement> | 'cancel') => void;
    imageRef?: React.RefObject<HTMLImageElement>;
    isDragOver?: boolean;
    onEdit?: () => void;
}> = ({ title, imageUrl, placeholder, error, isLoading, isDraggable, isDropTarget, isAwaitingPlacement, onDragStart, onDragOver, onDragLeave, onDrop, onClick, imageRef, isDragOver, onEdit }) => (
    <div className="flex-1 flex flex-col">
        <h3 className="text-xs text-gray-400 mb-2 text-center">{title}</h3>
        <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={onClick}
            draggable={isDraggable}
            onDragStart={onDragStart}
            className={`w-full relative aspect-video bg-gray-800 rounded-lg flex items-center justify-center border-2 border-dashed  p-2 transition-all duration-200
                ${isDropTarget && isDragOver ? 'border-purple-500 bg-purple-900/20' : 'border-gray-700'}
                ${isAwaitingPlacement ? 'cursor-crosshair border-purple-500' : ''}
                ${isDraggable ? 'cursor-grab' : ''}
            `}
        >
            {imageUrl && onEdit && !isLoading && !isAwaitingPlacement && (
                <button
                    onClick={(e) => { e.stopPropagation(); onEdit(); }}
                    className="absolute top-2 right-2 p-1.5 bg-gray-900/60 text-gray-300 rounded-full hover:bg-purple-600 hover:text-white transition-colors z-20"
                    title={`Edit ${title}`}
                >
                    <PenToolIcon className="w-4 h-4" />
                </button>
            )}
            {isAwaitingPlacement && <PlacementOverlay onCancel={onClick ? () => onClick('cancel') : () => {}} />}
            {isLoading ? <LoadingIndicator /> :
             error ? <p className="text-red-500 text-xs text-center px-2">{error}</p> :
             imageUrl ? (
                <img
                    ref={imageRef}
                    src={imageUrl}
                    alt={title}
                    className="rounded-md max-w-full max-h-full object-contain pointer-events-none" // pointer-events-none on img to ensure parent div gets clicks
                />
            ) : (
                <>
                    <img src={placeholderImageUrl} alt="Placeholder" className="rounded-md max-w-full max-h-full object-contain opacity-20 pointer-events-none" />
                    <p className="absolute text-gray-500 text-xs text-center px-2 pointer-events-none">{placeholder}</p>
                </>
            )}
        </div>
    </div>
);

const HistoryCard: React.FC<{
    url: string;
    label?: string;
    onDragStart: (e: React.DragEvent<HTMLDivElement>) => void;
}> = ({ url, label, onDragStart }) => (
    <div
        draggable
        onDragStart={onDragStart}
        className="flex-shrink-0 w-24 h-24 bg-gray-800 rounded-md p-1 border-2 border-transparent hover:border-purple-500 cursor-grab transition-colors relative group"
    >
        <img
            src={url}
            alt={label || 'History item'}
            className="w-full h-full object-contain rounded-sm"
        />
        {label && (
            <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-[10px] text-center py-0.5 rounded-b-sm pointer-events-none">
                {label}
            </div>
        )}
    </div>
);


export const ImageEditorPreview: React.FC<ImageEditorPreviewProps> = ({ 
    sceneUrl, 
    objectUrl, 
    objectHistory,
    fusionResultUrl,
    pixshopResultUrl,
    error, 
    isLoading, 
    isAwaitingPlacement,
    onInitiateFusion,
    onPlacement,
    onCancelPlacement,
    onSetObjectAsScene,
    onObjectDrop,
    onSetSceneFromUrl,
    onSetObjectFromUrl,
    onEditScene,
    onEditObject,
}) => {
    const sceneImageRef = useRef<HTMLImageElement>(null);
    const [isDragOverScene, setIsDragOverScene] = useState(false);
    const [isDragOverObject, setIsDragOverObject] = useState(false);

    const handleObjectDragStart = (e: React.DragEvent<HTMLDivElement>) => {
        if (!objectUrl) return;
        // For fusion
        e.dataTransfer.setData("source", "object");
        // For setting as scene/object
        e.dataTransfer.setData("imageURL", objectUrl);
        e.dataTransfer.effectAllowed = "move";
    };

    const handleHistoryDragStart = (e: React.DragEvent<HTMLDivElement>, url: string) => {
        e.dataTransfer.setData("imageURL", url);
        e.dataTransfer.effectAllowed = "copyMove";
    };

    const handleSceneDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOverScene(true);
    };

    const handleSceneDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOverScene(false);
    };
    
    const handleSceneDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOverScene(false);
        const source = e.dataTransfer.getData("source");
        const imageUrl = e.dataTransfer.getData("imageURL");

        // FIX: Prioritize the 'source' check. If the drag came from the main "Object"
        // preview, it's a fusion request. Otherwise, it's a regular URL drop
        // from history or another source.
        if (source === "object") {
            onInitiateFusion();
        } else if (imageUrl) {
            onSetSceneFromUrl(imageUrl);
        }
    };

    const handleObjectDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOverObject(true);
    };

    const handleObjectDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOverObject(false);
    };
    
    const handleObjectDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOverObject(false);
        const imageUrl = e.dataTransfer.getData("imageURL");
        const file = e.dataTransfer.files?.[0];

        if (imageUrl) {
            onSetObjectFromUrl(imageUrl);
        } else if (file) {
            onObjectDrop(file);
        }
    };
    
    const handlePlacementClick = (e: React.MouseEvent<HTMLDivElement> | 'cancel') => {
        if (e === 'cancel') {
            onCancelPlacement();
            return;
        }

        if (!isAwaitingPlacement || !sceneImageRef.current) return;
        const imageEl = sceneImageRef.current;
        const rect = imageEl.getBoundingClientRect();
        const { renderedWidth, renderedHeight, offsetX, offsetY } = getRenderedImageRect(imageEl);

        const containerX = e.clientX - rect.left;
        const containerY = e.clientY - rect.top;

        if (containerX < offsetX || containerX > offsetX + renderedWidth || containerY < offsetY || containerY > offsetY + renderedHeight) {
            return; // Click was in the padded area
        }

        const imageX = containerX - offsetX;
        const imageY = containerY - offsetY;
        
        const xPercent = (imageX / renderedWidth) * 100;
        const yPercent = (imageY / renderedHeight) * 100;

        onPlacement({ xPercent, yPercent });
    };

    const hasHistory = fusionResultUrl || pixshopResultUrl || objectHistory.length > 0;
    const filteredHistory = objectHistory.filter(url => url !== fusionResultUrl && url !== pixshopResultUrl);

    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-xl text-purple-400 mb-2 invisible lg:visible">Image Preview</h2>
             <div className="flex flex-col sm:flex-row gap-4">
                <PreviewBox 
                    title="Scene" 
                    imageUrl={sceneUrl}
                    placeholder="This is the scene. Drop an object here."
                    isDropTarget={true}
                    onDragOver={handleSceneDragOver}
                    onDragLeave={handleSceneDragLeave}
                    onDrop={handleSceneDrop}
                    onClick={handlePlacementClick}
                    imageRef={sceneImageRef}
                    isAwaitingPlacement={isAwaitingPlacement}
                    isDragOver={isDragOverScene}
                    onEdit={sceneUrl ? onEditScene : undefined}
                />
                <div className="flex-1 flex flex-col gap-2">
                    <PreviewBox 
                        title="Object" 
                        imageUrl={objectUrl} 
                        placeholder="Drop an image here, or generate one." 
                        error={error} 
                        isLoading={isLoading}
                        isDraggable={!!objectUrl}
                        onDragStart={handleObjectDragStart}
                        isDropTarget={true}
                        onDragOver={handleObjectDragOver}
                        onDragLeave={handleObjectDragLeave}
                        onDrop={handleObjectDrop}
                        isDragOver={isDragOverObject}
                        onEdit={objectUrl ? onEditObject : undefined}
                    />
                     {objectUrl && !isLoading && !isAwaitingPlacement && (
                        <button
                            onClick={onSetObjectAsScene}
                            className="flex items-center justify-center gap-2 w-full text-xs py-1.5 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 transition-colors"
                            aria-label="Use this image as the new scene"
                        >
                            <UseAsOriginalIcon />
                            Use as Scene
                        </button>
                    )}
                </div>
            </div>
             {sceneUrl && objectUrl && !isAwaitingPlacement && (
                <p className="text-xs text-gray-500 text-center mt-2">
                    Drag the <span className="text-purple-400">Object</span> onto the <span className="text-gray-300">Scene</span> to start Fusion.
                </p>
            )}

            {hasHistory && (
                <div className="mt-4">
                    <h3 className="text-sm text-gray-400 mb-2">Object History</h3>
                    <div className="flex gap-2 overflow-x-auto pb-2 -mb-2 bg-gray-900/50 p-2 rounded-lg border border-gray-800">
                        {fusionResultUrl && (
                            <HistoryCard
                                url={fusionResultUrl}
                                label="Last Fusion"
                                onDragStart={(e) => handleHistoryDragStart(e, fusionResultUrl)}
                            />
                        )}
                        {pixshopResultUrl && (
                            <HistoryCard
                                url={pixshopResultUrl}
                                label="Last Pixshop"
                                onDragStart={(e) => handleHistoryDragStart(e, pixshopResultUrl)}
                            />
                        )}
                        {filteredHistory.map((url, index) => (
                             <HistoryCard
                                key={`${url.slice(-20)}-${index}`}
                                url={url}
                                onDragStart={(e) => handleHistoryDragStart(e, url)}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
