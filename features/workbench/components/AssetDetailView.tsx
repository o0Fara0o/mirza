import React, { useState, useEffect } from 'react';
import { ProjectState } from '../../../hooks/useProjectPersistence';
import { Asset } from '../../../types';
import { Image as ImageIcon } from 'lucide-react';

interface AssetEditorProps {
    asset: Asset;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

const SmallSpinner: React.FC = () => (
    <div className="w-6 h-6 border-2 border-t-purple-400 border-gray-600 rounded-full animate-spin"></div>
);

const LabeledTextarea: React.FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
    className?: string;
}> = ({ label, value, onChange, placeholder, rows = 3, className = '' }) => (
    <div className={`flex flex-col gap-1 ${className}`}>
        <label className="text-xs text-gray-400 font-semibold">{label}</label>
        <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={rows}
            className="w-full bg-gray-800/80 p-2 text-sm text-gray-200 placeholder-gray-500 rounded-md border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
        />
    </div>
);

export const AssetEditor: React.FC<AssetEditorProps> = ({ asset, onStateChange }) => {
    const [name, setName] = useState(asset.name);

    useEffect(() => {
        const handler = setTimeout(() => {
            if (name !== asset.name) {
                updateAsset('name', name);
            }
        }, 500); // Debounce name update
        return () => clearTimeout(handler);
    }, [name, asset.name]);

    const updateAsset = (field: string, value: any) => {
        onStateChange(draft => {
            const assetCollections: (Asset[])[] = [draft.assets.characters, draft.assets.scenes, draft.assets.images, draft.assets.scripts];
            for (const collection of assetCollections) {
                const foundAsset = collection.find(a => a.id === asset.id);
                if (foundAsset) {
                    (foundAsset as any)[field] = value;
                    break;
                }
            }
        });
    };

    const renderAssetFields = () => {
        switch (asset.type) {
            case 'character':
            case 'scene':
                return (
                    <>
                        <div className="w-full aspect-video bg-gray-900 rounded-md flex items-center justify-center relative overflow-hidden border border-gray-700">
                            {asset.isGeneratingImage ? <SmallSpinner /> : 
                             asset.generationError ? <p className="text-red-400 text-xs text-center p-2">{asset.generationError}</p> :
                             asset.imageUrl ? <img src={asset.imageUrl} className="w-full h-full object-cover" /> :
                             <ImageIcon className="w-10 h-10 text-gray-600" />
                            }
                        </div>
                        <LabeledTextarea
                            label="Description"
                            value={asset.description}
                            onChange={(v) => updateAsset('description', v)}
                            placeholder="A detailed description..."
                            rows={5}
                        />
                        <LabeledTextarea
                            label="Visual Prompt"
                            value={asset.visualPrompt}
                            onChange={(v) => updateAsset('visualPrompt', v)}
                            placeholder="A prompt for the image generator..."
                            rows={4}
                        />
                    </>
                );
            case 'script':
                 return (
                     <LabeledTextarea
                        label="Script Content"
                        value={asset.content}
                        onChange={(v) => updateAsset('content', v)}
                        placeholder="Write your script here..."
                        rows={20}
                        className="h-full"
                    />
                 );
            case 'image':
                return (
                     <div className="w-full aspect-video bg-gray-900 rounded-md flex items-center justify-center relative overflow-hidden border border-gray-700">
                        {asset.content ? <img src={asset.content} className="w-full h-full object-contain" /> : <ImageIcon className="w-10 h-10 text-gray-600" />}
                    </div>
                );
            default:
                return <p className="text-gray-500">Asset type not recognized.</p>;
        }
    };
    
    return (
        <div className="w-full h-full flex flex-col gap-4">
            <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent p-1 text-xl font-bold text-gray-200 rounded-md focus:outline-none focus:bg-gray-800 focus:ring-2 focus:ring-purple-500"
            />
            {renderAssetFields()}
        </div>
    );
};