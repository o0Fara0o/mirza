import React, { useState, useEffect, useRef } from 'react';
import { Tab, Hotspot, Preset, SegmentationMask } from '../types';
import { EditablePresetGrid } from './EditablePresetGrid';

interface ControlPanelProps {
    activeTab: Tab;
    onTabChange: (tab: Tab) => void;
    onGenerate: (prompt: string, type: 'retouch' | 'adjust' | 'filter') => void;
    isLoading: boolean;
    hotspot: Hotspot | null;
    onClearHotspot: () => void;
    onApplyCrop: () => void;
    isCropReady: boolean;
    onTransform: (transformation: 'rotate-left' | 'rotate-right' | 'flip-horizontal' | 'flip-vertical') => void;
    adjustmentPresets: Preset[];
    onUpdateAdjustment: (id: string, name: string, prompt: string) => void;
    onAddAdjustment: () => Preset;
    onDeleteAdjustment: (id: string) => void;
    filterPresets: Preset[];
    onUpdateFilter: (id: string, name: string, prompt: string) => void;
    onAddFilter: () => Preset;
    onDeleteFilter: (id: string) => void;
    cropAspect: number | undefined;
    onCropAspectChange: (aspect: number | undefined) => void;
    isSegmenting: boolean;
    masks: SegmentationMask[] | null;
    hoveredMaskIndex: number | null;
    objectForFusion: File | null;
    onObjectForFusionChange: (file: File | null) => void;
    fusionPrompt: string;
    onFusionPromptChange: (value: string) => void;
}

const TabButton: React.FC<{
    label: string;
    isActive: boolean;
    onClick: () => void;
    disabled: boolean;
}> = ({ label, isActive, onClick, disabled }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 ${
            isActive
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
    >
        {label}
    </button>
);


const PromptInput: React.FC<{
    onGenerate: (prompt: string) => void;
    isLoading: boolean;
    placeholder: string;
    initialPrompt?: string;
}> = ({ onGenerate, isLoading, placeholder, initialPrompt = '' }) => {
    const [prompt, setPrompt] = useState(initialPrompt);

    useEffect(() => {
        setPrompt(initialPrompt);
    }, [initialPrompt]);
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (prompt.trim() && !isLoading) {
            onGenerate(prompt.trim());
            setPrompt('');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="w-full">
            <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={placeholder}
                disabled={isLoading}
                className="w-full h-24 p-2 bg-gray-800/80 border border-gray-600 rounded-md text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            />
            <button
                type="submit"
                disabled={isLoading || !prompt.trim()}
                className="w-full mt-2 px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-purple-800/50 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? 'Processing...' : 'Generate Edit'}
            </button>
        </form>
    );
};

const TransformButton: React.FC<{
    onClick: () => void;
    disabled: boolean;
    children: React.ReactNode;
}> = ({ onClick, disabled, children }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className="w-full p-3 bg-gray-700/50 text-gray-300 text-sm rounded-md hover:bg-gray-700 disabled:opacity-50 transition-colors text-center"
    >
        {children}
    </button>
);

const FusionPanel: React.FC<{
    objectFile: File | null;
    onObjectFileChange: (file: File | null) => void;
    isLoading: boolean;
    prompt: string;
    onPromptChange: (value: string) => void;
}> = ({ objectFile, onObjectFileChange, isLoading, prompt, onPromptChange }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(null);
    
    useEffect(() => {
        if (!objectFile) {
            setPreview(null);
            return;
        }
        const url = URL.createObjectURL(objectFile);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [objectFile]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            onObjectFileChange(file);
        }
    };
    
    const instructionText = objectFile 
        ? "Now, click on the main image to place the object."
        : "Upload an image of an object to place into the scene.";
    
    return (
        <div className="space-y-4">
            <p className="text-sm text-gray-400">{instructionText}</p>
            <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-gray-300">Object Image</label>
                <input
                    type="file"
                    ref={inputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                    disabled={isLoading}
                />
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={isLoading}
                    className="flex items-center gap-3 w-full p-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 disabled:opacity-50 transition-colors"
                >
                    {preview && <img src={preview} alt="Object preview" className="h-10 w-10 object-contain rounded bg-black/20" />}
                    <span className="truncate flex-grow text-left">{objectFile ? objectFile.name : 'Choose an image...'}</span>
                </button>
                 {objectFile && (
                    <button onClick={() => onObjectFileChange(null)} className="text-xs text-red-400 hover:underline text-right">
                        Clear Selection
                    </button>
                )}
            </div>

            {objectFile && (
                <div className="flex flex-col gap-2">
                    <label htmlFor="fusion-prompt" className="text-sm font-semibold text-gray-300">
                        Additional Instructions (Optional)
                    </label>
                    <textarea
                        id="fusion-prompt"
                        value={prompt}
                        onChange={(e) => onPromptChange(e.target.value)}
                        placeholder="e.g., 'make it smaller and place it on the shelf' or 'add a shadow as if the sun is on the left'"
                        disabled={isLoading}
                        className="w-full h-24 p-2 bg-gray-800/80 border border-gray-600 rounded-md text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                    />
                </div>
            )}

             <div className="p-3 bg-gray-900/50 rounded-md text-xs text-gray-400">
                <h4 className="font-semibold text-gray-300 mb-1">Tip:</h4>
                For best results, use an object with a transparent or simple background (like a PNG). The AI will attempt to blend it seamlessly.
            </div>
        </div>
    );
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ 
    activeTab, 
    onTabChange,
    onGenerate,
    isLoading,
    hotspot,
    onClearHotspot,
    onApplyCrop,
    isCropReady,
    onTransform,
    adjustmentPresets,
    onUpdateAdjustment,
    onAddAdjustment,
    onDeleteAdjustment,
    filterPresets,
    onUpdateFilter,
    onAddFilter,
    onDeleteFilter,
    cropAspect,
    onCropAspectChange,
    isSegmenting,
    masks,
    hoveredMaskIndex,
    objectForFusion,
    onObjectForFusionChange,
    fusionPrompt,
    onFusionPromptChange,
 }) => {
    const isBusy = isLoading || isSegmenting;

    const renderPanelContent = () => {
        switch (activeTab) {
            case Tab.Retouch:
                return (
                    <div>
                        <p className="text-sm text-gray-400 mb-2">
                           {hotspot ? 'Describe the change for the selected area.' : 'Click on the image to select an area to edit.'}
                        </p>
                        {hotspot && (
                           <button onClick={onClearHotspot} className="text-xs text-red-400 hover:underline mb-2">Clear Selection</button>
                        )}
                        <PromptInput
                            onGenerate={(prompt) => onGenerate(prompt, 'retouch')}
                            isLoading={isLoading}
                            placeholder={hotspot ? "e.g., 'remove the car' or 'make the flower blue'" : 'Select an area first...'}
                        />
                    </div>
                );
            case Tab.Adjust:
                return (
                    <div>
                         <p className="text-sm text-gray-400 mb-2">Apply global adjustments. Double-click a preset to edit.</p>
                         <EditablePresetGrid 
                            presets={adjustmentPresets} 
                            onSelect={(prompt) => onGenerate(prompt, 'adjust')} 
                            isLoading={isLoading}
                            onUpdate={onUpdateAdjustment}
                            onAdd={onAddAdjustment}
                            onDelete={onDeleteAdjustment}
                         />
                         <div className="my-3 text-center text-xs text-gray-500">OR</div>
                         <PromptInput
                            onGenerate={(prompt) => onGenerate(prompt, 'adjust')}
                            isLoading={isLoading}
                            placeholder="e.g., 'make the lighting more dramatic'"
                        />
                    </div>
                );
            case Tab.Filters:
                return (
                    <div>
                         <p className="text-sm text-gray-400 mb-2">Apply a stylistic filter. Double-click a preset to edit.</p>
                         <EditablePresetGrid 
                            presets={filterPresets} 
                            onSelect={(prompt) => onGenerate(prompt, 'filter')} 
                            isLoading={isLoading}
                            onUpdate={onUpdateFilter}
                            onAdd={onAddFilter}
                            onDelete={onDeleteFilter}
                         />
                         <div className="my-3 text-center text-xs text-gray-500">OR</div>
                         <PromptInput
                            onGenerate={(prompt) => onGenerate(prompt, 'filter')}
                            isLoading={isLoading}
                            placeholder="e.g., 'apply a comic book style'"
                        />
                    </div>
                );
            case Tab.Crop:
                 return (
                    <div>
                        <p className="text-sm text-gray-400 mb-2">Aspect Ratio:</p>
                        <div className="grid grid-cols-4 gap-2 mb-4">
                            {[
                                { label: 'Free', value: undefined },
                                { label: '1:1', value: 1 / 1 },
                                { label: '16:9', value: 16 / 9 },
                                { label: '9:16', value: 9 / 16 },
                            ].map(({ label, value }) => (
                                <button
                                    key={label}
                                    onClick={() => onCropAspectChange(value)}
                                    className={`py-2 text-xs font-medium rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 ${
                                        cropAspect === value
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <p className="text-sm text-gray-400 mb-4">
                           Click and drag on the image to select an area to crop.
                        </p>
                        <button
                            onClick={onApplyCrop}
                            disabled={isLoading || !isCropReady}
                            className="w-full px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-purple-800/50 disabled:cursor-not-allowed transition-colors"
                        >
                            Apply Crop
                        </button>
                    </div>
                );
            case Tab.Mask:
                return (
                    <div className="space-y-3">
                        <p className="text-sm text-gray-400">
                            Hover over the image to highlight different objects.
                        </p>
                        {isSegmenting && (
                            <div className="flex items-center gap-2 text-purple-400">
                                <div className="w-4 h-4 border-2 border-t-purple-400 border-gray-600 rounded-full animate-spin"></div>
                                <span className="text-sm">Analyzing image...</span>
                            </div>
                        )}
                        {masks && !isSegmenting && (
                            <div className="p-3 bg-gray-900/50 rounded-md min-h-[4rem] flex items-center justify-center">
                                <p className="text-sm text-gray-300 text-center">
                                    {hoveredMaskIndex !== null && masks[hoveredMaskIndex]
                                        ? `Identified: "${masks[hoveredMaskIndex].label}"`
                                        : "Hover over an object to see its label."
                                    }
                                </p>
                            </div>
                        )}
                        {masks && masks.length === 0 && !isSegmenting && (
                            <p className="text-sm text-yellow-400 text-center p-3 bg-yellow-900/20 rounded-md">
                                No distinct objects were detected in this image.
                            </p>
                        )}
                    </div>
                );
            case Tab.Transform:
                 return (
                    <div className="space-y-3">
                        <p className="text-sm text-gray-400 mb-1">
                           Apply basic image transformations.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                             <TransformButton onClick={() => onTransform('rotate-left')} disabled={isLoading}>Rotate Left</TransformButton>
                             <TransformButton onClick={() => onTransform('rotate-right')} disabled={isLoading}>Rotate Right</TransformButton>
                             <TransformButton onClick={() => onTransform('flip-horizontal')} disabled={isLoading}>Flip Horizontal</TransformButton>
                             <TransformButton onClick={() => onTransform('flip-vertical')} disabled={isLoading}>Flip Vertical</TransformButton>
                        </div>
                    </div>
                );
            case Tab.Fusion:
                return (
                    <FusionPanel
                        objectFile={objectForFusion}
                        onObjectFileChange={onObjectForFusionChange}
                        isLoading={isLoading}
                        prompt={fusionPrompt}
                        onPromptChange={onFusionPromptChange}
                    />
                );
        }
    }


    return (
        <div className="w-full md:w-80 lg:w-96 flex-shrink-0 bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg flex flex-col">
            <div className="flex justify-center p-2 bg-gray-900/50 border-b border-gray-700">
                <div className="flex flex-wrap justify-center gap-1 p-1 bg-gray-800 rounded-lg">
                    <TabButton label="Retouch" isActive={activeTab === Tab.Retouch} onClick={() => onTabChange(Tab.Retouch)} disabled={isBusy} />
                    <TabButton label="Adjust" isActive={activeTab === Tab.Adjust} onClick={() => onTabChange(Tab.Adjust)} disabled={isBusy} />
                    <TabButton label="Filters" isActive={activeTab === Tab.Filters} onClick={() => onTabChange(Tab.Filters)} disabled={isBusy} />
                    <TabButton label="Crop" isActive={activeTab === Tab.Crop} onClick={() => onTabChange(Tab.Crop)} disabled={isBusy} />
                    <TabButton label="Mask" isActive={activeTab === Tab.Mask} onClick={() => onTabChange(Tab.Mask)} disabled={isBusy} />
                    <TabButton label="Transform" isActive={activeTab === Tab.Transform} onClick={() => onTabChange(Tab.Transform)} disabled={isBusy} />
                    <TabButton label="Fusion" isActive={activeTab === Tab.Fusion} onClick={() => onTabChange(Tab.Fusion)} disabled={isBusy} />
                </div>
            </div>
            <div className="p-4 flex-grow overflow-y-auto">
                {renderPanelContent()}
            </div>
        </div>
    );
};