import React, { useState, useEffect, forwardRef, useRef, useLayoutEffect, useCallback } from 'react';
import { Hotspot, SegmentationMask } from '../types';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';

interface ImageCanvasProps {
    originalImage: string;
    currentImage: string;
    isComparing: boolean;
    hotspot: Hotspot | null;
    onHotspotChange: (hotspot: Hotspot | null) => void;
    isHotspottingEnabled: boolean;
    crop: Crop | undefined;
    onCropChange: (crop: Crop, percentCrop: Crop) => void;
    onCropComplete: (crop: PixelCrop) => void;
    isCroppingEnabled: boolean;
    aspect?: number;
    isMaskingEnabled: boolean;
    masks: SegmentationMask[] | null;
    hoveredMaskIndex: number | null;
    onHoveredMaskIndexChange: (index: number | null) => void;
    isFusionModeEnabled: boolean;
    onPlaceObject: (coords: { xPercent: number; yPercent: number; }) => void;
}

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


export const ImageCanvas = forwardRef<HTMLImageElement, ImageCanvasProps>(({
    originalImage,
    currentImage,
    isComparing,
    hotspot,
    onHotspotChange,
    isHotspottingEnabled,
    crop,
    onCropChange,
    onCropComplete,
    isCroppingEnabled,
    aspect,
    isMaskingEnabled,
    masks,
    hoveredMaskIndex,
    onHoveredMaskIndexChange,
    isFusionModeEnabled,
    onPlaceObject,
}, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const maskImagesRef = useRef<HTMLImageElement[]>([]);
    const containerRef = useRef<HTMLDivElement>(null);
    
    // Preload mask images into memory when masks data arrives
    useEffect(() => {
        if (masks) {
            maskImagesRef.current = masks.map(mask => {
                const img = new Image();
                img.src = mask.mask;
                return img;
            });
        } else {
            maskImagesRef.current = [];
        }
    }, [masks]);
    
    // Draw the hovered mask onto the canvas
    useLayoutEffect(() => {
        const canvas = canvasRef.current;
        const imageEl = (ref as React.RefObject<HTMLImageElement>)?.current;
        if (!canvas || !imageEl) return;

        // Match canvas resolution to the displayed image size for pixel-perfect drawing
        canvas.width = imageEl.clientWidth;
        canvas.height = imageEl.clientHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const imgToDraw = hoveredMaskIndex !== null ? maskImagesRef.current[hoveredMaskIndex] : null;

        if (isMaskingEnabled && imgToDraw && imgToDraw.complete) {
            const { renderedWidth, renderedHeight, offsetX, offsetY } = getRenderedImageRect(imageEl);
            ctx.globalAlpha = 0.4;
            ctx.drawImage(imgToDraw, offsetX, offsetY, renderedWidth, renderedHeight);
        }
    }, [hoveredMaskIndex, isMaskingEnabled, ref, currentImage, masks]);

    const handlePlacement = useCallback((clientX: number, clientY: number) => {
        const imageEl = (ref as React.RefObject<HTMLImageElement>)?.current;
        const containerEl = containerRef.current;
        if (!imageEl || !containerEl) return;

        const containerRect = containerEl.getBoundingClientRect();
        const { renderedWidth, renderedHeight, offsetX, offsetY } = getRenderedImageRect(imageEl);
        
        const pointX = clientX - containerRect.left;
        const pointY = clientY - containerRect.top;

        const imageX = pointX - offsetX;
        const imageY = pointY - offsetY;

        if (imageX < 0 || imageX > renderedWidth || imageY < 0 || imageY > renderedHeight) {
            console.warn("Action was outside the image boundaries.");
            return;
        }

        const xPercent = (imageX / renderedWidth) * 100;
        const yPercent = (imageY / renderedHeight) * 100;

        return { xPercent, yPercent };
    }, [ref]);


    const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const imageEl = (ref as React.RefObject<HTMLImageElement>)?.current;
        if (!imageEl) return;

        if (isFusionModeEnabled) {
            const coords = handlePlacement(e.clientX, e.clientY);
            if (coords) {
                onPlaceObject(coords);
            }
            return;
        }
        
        if (isHotspottingEnabled) {
            const rect = imageEl.getBoundingClientRect();
            const { renderedWidth, renderedHeight, offsetX, offsetY } = getRenderedImageRect(imageEl);
            
            const containerX = e.clientX - rect.left;
            const containerY = e.clientY - rect.top;

            if (containerX < offsetX || containerX > offsetX + renderedWidth || containerY < offsetY || containerY > offsetY + renderedHeight) {
                return;
            }

            const imageX = containerX - offsetX;
            const imageY = containerY - offsetY;

            const displayX = imageX + offsetX;
            const displayY = imageY + offsetY;

            const scaleX = imageEl.naturalWidth / renderedWidth;
            const scaleY = imageEl.naturalHeight / renderedHeight;
            
            const editX = Math.round(imageX * scaleX);
            const editY = Math.round(imageY * scaleY);

            onHotspotChange({
                display: { x: displayX, y: displayY },
                edit: { x: editX, y: editY }
            });
        }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const imageEl = (ref as React.RefObject<HTMLImageElement>)?.current;
        if (!isMaskingEnabled || !masks || !imageEl || imageEl.naturalWidth === 0) {
            if (hoveredMaskIndex !== null) onHoveredMaskIndexChange(null);
            return;
        }

        const rect = imageEl.getBoundingClientRect();
        const { renderedWidth, renderedHeight, offsetX, offsetY } = getRenderedImageRect(imageEl);
        
        const containerX = e.clientX - rect.left;
        const containerY = e.clientY - rect.top;

        if (containerX < offsetX || containerX > renderedWidth + offsetX || containerY < offsetY || containerY > renderedHeight + offsetY) {
            if (hoveredMaskIndex !== null) onHoveredMaskIndexChange(null);
            return;
        }

        const imageX = containerX - offsetX;
        const imageY = containerY - offsetY;

        let foundIndex = -1;
        for (let i = masks.length - 1; i >= 0; i--) {
            const mask = masks[i];
            const [xmin, ymin, xmax, ymax] = mask.box_2d;
            
            const boxLeft = xmin * renderedWidth;
            const boxTop = ymin * renderedHeight;
            const boxRight = xmax * renderedWidth;
            const boxBottom = ymax * renderedHeight;
            
            if (imageX >= boxLeft && imageX <= boxRight && imageY >= boxTop && imageY <= boxBottom) {
                foundIndex = i;
                break;
            }
        }
        
        if (hoveredMaskIndex !== foundIndex) {
            onHoveredMaskIndexChange(foundIndex > -1 ? foundIndex : null);
        }
    };
    
    const getCursor = () => {
        if (isHotspottingEnabled || isFusionModeEnabled) return 'cursor-crosshair';
        return '';
    }

    return (
        <div 
            ref={containerRef}
            className={`flex-grow w-full h-full bg-black flex items-center justify-center p-4 relative ${getCursor()}`}
            onClick={handleImageClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => onHoveredMaskIndexChange(null)}
        >
            <div className="relative max-w-full max-h-full">
                {/* Original Image (Bottom Layer for comparison) */}
                <img
                    src={originalImage}
                    alt="Original"
                    className="max-w-full max-h-full object-contain rounded-md shadow-lg"
                    style={{ opacity: isComparing ? 1 : 0, position: 'absolute', top: 0, left: 0 }}
                />

                {/* Cropping UI and Current Image */}
                <ReactCrop
                    crop={crop}
                    onChange={onCropChange}
                    onComplete={(c) => onCropComplete(c)}
                    disabled={!isCroppingEnabled}
                    aspect={aspect}
                >
                    <img
                        ref={ref}
                        src={currentImage}
                        alt="Current Edit"
                        className="max-w-full max-h-full object-contain rounded-md shadow-lg"
                        style={{ opacity: isComparing ? 0 : 1 }}
                    />
                </ReactCrop>
                
                {/* Canvas for Mask Overlay */}
                <canvas
                    ref={canvasRef}
                    className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
                />

                {/* Hotspot Indicator */}
                {hotspot && isHotspottingEnabled && (
                    <div
                        className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/50 border-2 border-white pointer-events-none"
                        style={{ left: hotspot.display.x, top: hotspot.display.y }}
                    >
                         <div className="w-full h-full rounded-full bg-blue-500 animate-pulse"></div>
                    </div>
                )}
            </div>
        </div>
    );
});
