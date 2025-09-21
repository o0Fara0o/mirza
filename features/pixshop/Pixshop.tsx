import React, { useState, useCallback, useRef, useEffect } from 'react';
import { StartScreen } from './components/StartScreen';
import { Header } from './components/Header';
import { ImageCanvas } from './components/ImageCanvas';
import { ControlPanel } from './components/ControlPanel';
// FIX: The component was trying to import the `PixshopState` type from the `useImageHistory` hook file, which does not export it. This change corrects the import path, sourcing `PixshopState` directly from the centralized `types.ts` file where it is defined and exported.
import { useImageHistory } from './hooks/useImageHistory';
import { PixshopState } from '../../types';
import { usePresetManager } from './hooks/usePresetManager';
import { Tab, Hotspot, Preset, SegmentationMask } from './types';
import { applyRetouch, applyAdjustment, applyFilter, dataUrlToFile, segmentImage, generateCompositeImage } from '../../services/geminiService';
import CoDrawing from '../codrawing/CoDrawing';
import type { Crop, PixelCrop } from 'react-image-crop';

// These will be the defaults if nothing is in localStorage
const DEFAULT_ADJUSTMENT_PRESETS: Omit<Preset, 'id'>[] = [
    { name: 'Enhance', prompt: 'Subtly enhance the colors, contrast, and sharpness of the image to make it pop.' },
    { name: 'Cinematic', prompt: 'Apply a cinematic color grade with slightly muted shadows and teal and orange tones.' },
    { name: 'Warm Light', prompt: 'Add a warm, soft light to the image, as if it were taken during the golden hour.' },
    { name: 'Vibrant', prompt: 'Boost the saturation and vibrancy of the colors to make the image more lively.' },
];

const DEFAULT_FILTER_PRESETS: Omit<Preset, 'id'>[] = [
    { name: 'Vintage', prompt: 'Apply a vintage film look with faded colors, grain, and a slight yellow tint.' },
    { name: 'Noir', prompt: 'Convert the image to a high-contrast black and white noir style.' },
    { name: 'Cyberpunk', prompt: 'Apply a cyberpunk aesthetic with neon pinks, blues, and purples.' },
    { name: 'Watercolor', prompt: 'Transform the image to look like a watercolor painting.' },
];


// Function to generate the cropped image
function getCroppedImg(
    image: HTMLImageElement,
    crop: PixelCrop,
    fileName: string
): Promise<File> {
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    canvas.width = crop.width;
    canvas.height = crop.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        return Promise.reject(new Error('Could not get canvas context.'));
    }

    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = crop.width * pixelRatio;
    canvas.height = crop.height * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
        image,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width,
        crop.height
    );

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('Canvas is empty.'));
                    return;
                }
                const file = new File([blob], fileName, { type: blob.type });
                resolve(file);
            },
            'image/png',
            1
        );
    });
}

// Function to perform client-side image transformations
async function transformImage(
    imageFile: File,
    transformation: { type: 'rotate'; degrees: 90 | -90 } | { type: 'flip'; direction: 'horizontal' | 'vertical' }
): Promise<File> {
    return new Promise((resolve, reject) => {
        const imageUrl = URL.createObjectURL(imageFile);
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                URL.revokeObjectURL(imageUrl);
                return reject(new Error('Canvas context not available'));
            }

            if (transformation.type === 'rotate') {
                const isRotated90 = Math.abs(transformation.degrees) === 90;
                if (isRotated90) {
                    canvas.width = image.height;
                    canvas.height = image.width;
                } else {
                    canvas.width = image.width;
                    canvas.height = image.height;
                }
                ctx.translate(canvas.width / 2, canvas.height / 2);
                ctx.rotate((transformation.degrees * Math.PI) / 180);
                ctx.drawImage(image, -image.width / 2, -image.height / 2);
            } else { // flip
                canvas.width = image.width;
                canvas.height = image.height;
                if (transformation.direction === 'horizontal') {
                    ctx.translate(canvas.width, 0);
                    ctx.scale(-1, 1);
                } else { // vertical
                    ctx.translate(0, canvas.height);
                    ctx.scale(1, -1);
                }
                ctx.drawImage(image, 0, 0, image.width, image.height);
            }

            canvas.toBlob(blob => {
                if (!blob) {
                    URL.revokeObjectURL(imageUrl);
                    return reject(new Error('Failed to create blob from canvas'));
                }
                const newFilename = `transform-${Date.now()}.png`;
                const newFile = new File([blob], newFilename, { type: 'image/png' });
                URL.revokeObjectURL(imageUrl);
                resolve(newFile);
            }, 'image/png', 1);
        };
        image.onerror = (err) => {
            URL.revokeObjectURL(imageUrl);
            reject(new Error(`Failed to load image for transformation: ${err}`));
        };
        image.src = imageUrl;
    });
}


export const Pixshop: React.FC<{ 
    initialImageUrl?: string | null,
    pixshopState: PixshopState;
    onStateChange: (newState: PixshopState) => void;
    onExit: () => void;
}> = ({ initialImageUrl, pixshopState, onStateChange, onExit }) => {
    const { 
        currentImage, 
        originalImage, 
        addImage, 
        undo, 
        redo, 
        reset, 
        canUndo, 
        canRedo 
    } = useImageHistory(pixshopState, onStateChange);
    
    const adjustments = usePresetManager('pixshop-adjust-presets', DEFAULT_ADJUSTMENT_PRESETS);
    const filters = usePresetManager('pixshop-filter-presets', DEFAULT_FILTER_PRESETS);

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<Tab>(Tab.Retouch);
    const [isComparing, setIsComparing] = useState(false);
    const [hotspot, setHotspot] = useState<Hotspot | null>(null);
    const [isCoDrawing, setIsCoDrawing] = useState(false);
    
    // Crop state
    const imgRef = useRef<HTMLImageElement>(null);
    const [crop, setCrop] = useState<Crop>();
    const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
    const [cropAspect, setCropAspect] = useState<number | undefined>();

    // Masking state
    const [isSegmenting, setIsSegmenting] = useState(false);
    const [masks, setMasks] = useState<SegmentationMask[] | null>(null);
    const [hoveredMaskIndex, setHoveredMaskIndex] = useState<number | null>(null);

    // Fusion state
    const [objectForFusion, setObjectForFusion] = useState<File | null>(null);
    const [fusionPrompt, setFusionPrompt] = useState('');

    const abortControllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (activeTab !== Tab.Crop) {
            setCrop(undefined);
            setCompletedCrop(undefined);
            setCropAspect(undefined);
        }
        if (activeTab !== Tab.Fusion) {
            setObjectForFusion(null);
            setFusionPrompt('');
        }
    }, [activeTab]);

    useEffect(() => {
        if (activeTab === Tab.Mask && !masks && !isSegmenting && currentImage) {
            const performSegmentation = async () => {
                setIsSegmenting(true);
                setError(null);
                try {
                    const currentImageFile = await dataUrlToFile(currentImage, 'segment.png');
                    const resultMasks = await segmentImage(currentImageFile);
                    setMasks(resultMasks);
                } catch (err) {
                    console.error(err);
                    setError(err instanceof Error ? err.message : 'Failed to generate masks.');
                } finally {
                    setIsSegmenting(false);
                }
            };
            performSegmentation();
        }
    }, [activeTab, masks, isSegmenting, currentImage]);

    const handleCropAspectChange = useCallback((aspect: number | undefined) => {
        setCropAspect(aspect);
        setCrop(undefined);
        setCompletedCrop(undefined);
    }, []);

    const handleFileSelect = useCallback(async (file: File) => {
        await reset(file);
        setError(null);
        setHotspot(null);
        setCrop(undefined);
        setCompletedCrop(undefined);
        setMasks(null);
        setHoveredMaskIndex(null);
        setObjectForFusion(null);
        setFusionPrompt('');
    }, [reset]);

    const handleStartWithDataUrl = useCallback(async (imageUrl: string) => {
        try {
            const file = await dataUrlToFile(imageUrl, `initial-object-${Date.now()}.png`);
            await reset(file);
            setError(null);
            setHotspot(null);
            setCrop(undefined);
            setCompletedCrop(undefined);
            setMasks(null);
            setHoveredMaskIndex(null);
            setObjectForFusion(null);
            setFusionPrompt('');
        } catch (err) {
            console.error("Failed to start Pixshop project with data URL", err);
            setError(err instanceof Error ? err.message : 'Could not use the provided image.');
        }
    }, [reset]);

    const handleGenerate = useCallback(async (prompt: string, type: 'retouch' | 'adjust' | 'filter') => {
        if (!currentImage || !prompt) return;

        abortControllerRef.current = new AbortController();
        const { signal } = abortControllerRef.current;

        const cancellationPromise = new Promise<never>((_, reject) => {
            signal.addEventListener('abort', () => {
                const error = new Error("Operation cancelled by user.");
                error.name = "AbortError";
                reject(error);
            });
        });

        setIsLoading(true);
        setError(null);
        
        if (type === 'retouch') {
            setHotspot(null);
        }

        try {
            const currentImageFile = await dataUrlToFile(currentImage, 'current.png');
            let apiCall: Promise<string>;

            if (type === 'retouch' && hotspot?.edit) {
                apiCall = applyRetouch(currentImageFile, prompt, hotspot.edit);
            } else if (type === 'adjust') {
                apiCall = applyAdjustment(currentImageFile, prompt);
            } else if (type === 'filter') {
                apiCall = applyFilter(currentImageFile, prompt);
            } else {
                apiCall = applyAdjustment(currentImageFile, prompt);
            }

            const resultDataUrl = await Promise.race([apiCall, cancellationPromise]);
            const newImageFile = await dataUrlToFile(resultDataUrl, `edit-${Date.now()}.png`);
            
            await addImage(newImageFile);

        } catch (err) {
            const isAbort = err instanceof Error && err.name === 'AbortError';
            if (!isAbort) {
                console.error(err);
                setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            }
        } finally {
            setIsLoading(false);
            abortControllerRef.current = null;
        }
    }, [currentImage, addImage, hotspot]);
    
    const handlePlaceObject = useCallback(async (coords: { xPercent: number; yPercent: number; }) => {
        if (!currentImage || !objectForFusion) return;

        setIsLoading(true);
        setError(null);

        try {
            const currentImageFile = await dataUrlToFile(currentImage, 'current.png');
            const resultDataUrl = await generateCompositeImage(
                objectForFusion,
                currentImageFile,
                coords,
                fusionPrompt
            );
            const newImageFile = await dataUrlToFile(resultDataUrl, `fusion-${Date.now()}.png`);
            await addImage(newImageFile);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during fusion.');
        } finally {
            setIsLoading(false);
        }

    }, [currentImage, objectForFusion, addImage, fusionPrompt]);

    const handleCancel = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
    };

    const handleApplyCrop = useCallback(async () => {
        if (!completedCrop || !imgRef.current) return;
        
        try {
            const croppedImageFile = await getCroppedImg(
                imgRef.current,
                completedCrop,
                `crop-${Date.now()}.png`
            );
            await addImage(croppedImageFile);
            setCrop(undefined);
            setCompletedCrop(undefined);
        } catch (e) {
            console.error(e);
            setError('Failed to apply crop.');
        }
    }, [completedCrop, addImage]);

    const handleTransform = useCallback(async (transformationType: 'rotate-left' | 'rotate-right' | 'flip-horizontal' | 'flip-vertical') => {
        if (!currentImage || isLoading) return;

        setError(null);
        
        try {
            const currentImageFile = await dataUrlToFile(currentImage, 'current.png');
            let transformation: Parameters<typeof transformImage>[1];
            switch (transformationType) {
                case 'rotate-left':
                    transformation = { type: 'rotate', degrees: -90 };
                    break;
                case 'rotate-right':
                    transformation = { type: 'rotate', degrees: 90 };
                    break;
                case 'flip-horizontal':
                    transformation = { type: 'flip', direction: 'horizontal' };
                    break;
                case 'flip-vertical':
                    transformation = { type: 'flip', direction: 'vertical' };
                    break;
            }

            const newImageFile = await transformImage(currentImageFile, transformation);
            await addImage(newImageFile);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during transformation.');
        }
    }, [currentImage, addImage, isLoading]);

    const handleCoDrawFinish = async (newImageUrl: string) => {
        try {
            const newImageFile = await dataUrlToFile(newImageUrl, `codraw-${Date.now()}.png`);
            await addImage(newImageFile);
        } catch (err) {
            setError('Failed to process co-drawing result.');
            console.error(err);
        } finally {
            setIsCoDrawing(false);
        }
    };
    
    // If a new initial image URL is provided, reset the editor state with it.
    useEffect(() => {
        // Only reset if the provided URL is different from the original image in the current history.
        if (initialImageUrl && initialImageUrl !== originalImage) {
            handleStartWithDataUrl(initialImageUrl);
        }
    }, [initialImageUrl, originalImage, handleStartWithDataUrl]);


    if (!currentImage || !originalImage) {
        return (
            <StartScreen 
                onFileSelect={handleFileSelect} 
                initialImageUrl={initialImageUrl}
                onUseInitialImage={handleStartWithDataUrl}
            />
        );
    }

    if (isCoDrawing) {
        return (
            <CoDrawing
                initialImageUrl={currentImage}
                onFinish={handleCoDrawFinish}
                onCancel={() => setIsCoDrawing(false)}
            />
        );
    }
    
    const isBusy = isLoading || isSegmenting;

    return (
        <div className="w-full h-full flex flex-col bg-gray-900/50 border border-gray-800 rounded-lg overflow-hidden">
            <Header
                onUndo={undo}
                canUndo={canUndo && !isBusy}
                onRedo={redo}
                canRedo={canRedo && !isBusy}
                onReset={() => reset()}
                onDownload={() => {
                    const link = document.createElement('a');
                    link.href = currentImage;
                    link.download = `pixshop-edit-${Date.now()}.png`;
                    link.click();
                }}
                isProcessing={isLoading}
                onCompareToggle={setIsComparing}
                onCancel={handleCancel}
                onCoDraw={() => setIsCoDrawing(true)}
                onExit={onExit}
            />

            <main className="flex-grow flex flex-col md:flex-row gap-4 p-4 overflow-y-auto">
                <ImageCanvas
                    ref={imgRef}
                    originalImage={originalImage}
                    currentImage={currentImage}
                    isComparing={isComparing}
                    hotspot={hotspot}
                    onHotspotChange={setHotspot}
                    isHotspottingEnabled={activeTab === Tab.Retouch && !isBusy}
                    crop={crop}
                    onCropChange={(c, pc) => setCrop(c)}
                    onCropComplete={setCompletedCrop}
                    isCroppingEnabled={activeTab === Tab.Crop && !isBusy}
                    aspect={cropAspect}
                    isMaskingEnabled={activeTab === Tab.Mask && !isBusy}
                    masks={masks}
                    hoveredMaskIndex={hoveredMaskIndex}
                    onHoveredMaskIndexChange={setHoveredMaskIndex}
                    isFusionModeEnabled={activeTab === Tab.Fusion && !!objectForFusion && !isBusy}
                    onPlaceObject={handlePlaceObject}
                />
                <ControlPanel
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    onGenerate={handleGenerate}
                    isLoading={isLoading}
                    hotspot={hotspot}
                    onClearHotspot={() => setHotspot(null)}
                    onApplyCrop={handleApplyCrop}
                    isCropReady={!!completedCrop?.width && !!completedCrop?.height}
                    onTransform={handleTransform}
                    adjustmentPresets={adjustments.presets}
                    onUpdateAdjustment={adjustments.updatePreset}
                    onAddAdjustment={adjustments.addPreset}
                    onDeleteAdjustment={adjustments.deletePreset}
                    filterPresets={filters.presets}
                    onUpdateFilter={filters.updatePreset}
                    onAddFilter={filters.addPreset}
                    onDeleteFilter={filters.deletePreset}
                    cropAspect={cropAspect}
                    onCropAspectChange={handleCropAspectChange}
                    isSegmenting={isSegmenting}
                    masks={masks}
                    hoveredMaskIndex={hoveredMaskIndex}
                    objectForFusion={objectForFusion}
                    onObjectForFusionChange={setObjectForFusion}
                    fusionPrompt={fusionPrompt}
                    onFusionPromptChange={setFusionPrompt}
                />
            </main>

            {error && (
                <div className="bg-red-500/20 text-red-300 text-sm p-3 text-center border-t border-red-500/30">
                   Error: {error}
                </div>
            )}
        </div>
    );
};
