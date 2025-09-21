import React, { useState } from 'react';
import { StoryCharacter, StoryObject } from '../../../types';
import { Plus, User, SlidersHorizontal, Box, ChevronDown } from 'lucide-react';
import { FlippableAssetCard } from '../components/FlippableAssetCard';

interface StoryAssetsPanelProps {
    characters: StoryCharacter[];
    objects: StoryObject[];
    onUpdateCharacter: (id: string, field: keyof StoryCharacter, value: any) => void;
    onDeleteCharacter: (id: string) => void;
    onAddCharacter: () => void;
    onUpdateObject: (id: string, field: keyof StoryObject, value: any) => void;
    onDeleteObject: (id: string) => void;
    onAddObject: () => void;
    onStartEditingImage: (type: 'character' | 'object' | 'scene', id: string, imageUrl: string) => void;
    flippedAssetId: string | null;
    onFlipAsset: (id: string | null) => void;
    onRegenerateCharacter: (id: string, newPrompt: string) => void;
    onRegenerateObject: (id: string, newPrompt: string) => void;
    onBackgroundClick: () => void;
    onEditDirectives: () => void;
}

const AssetSection: React.FC<{
    title: string,
    icon: React.ReactNode,
    assets: (StoryCharacter | StoryObject)[],
    assetType: 'character' | 'object',
    onAdd: () => void,
    onDelete: (id: string) => void,
    onUpdate: (id: string, field: any, value: any) => void,
    onRegenerate: (id: string, prompt: string) => void,
    onStartEditingImage: (type: 'character' | 'object' | 'scene', id: string, url: string) => void,
    flippedAssetId: string | null,
    onFlipAsset: (id: string | null) => void,
}> = ({ title, icon, assets, assetType, onAdd, onDelete, onUpdate, onRegenerate, onStartEditingImage, flippedAssetId, onFlipAsset }) => {
    const [isOpen, setIsOpen] = useState(true);

    return (
        <div className="border-b border-gray-700">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center p-3 hover:bg-gray-700/50">
                <h3 className="text-lg font-semibold text-gray-300 flex items-center gap-2">
                    {icon}
                    {title} ({assets.length})
                </h3>
                <ChevronDown size={20} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="p-2 flex flex-col gap-2 max-h-80 overflow-y-auto">
                    {assets.map(asset => (
                        <FlippableAssetCard
                            key={asset.id}
                            asset={asset}
                            isFlipped={flippedAssetId === asset.id}
                            onFlip={(e) => {
                                e.stopPropagation();
                                onFlipAsset(flippedAssetId === asset.id ? null : asset.id);
                            }}
                            onUpdatePrompt={(newPrompt) => onUpdate(asset.id, 'visualPrompt', newPrompt)}
                            onRegenerate={(newPrompt) => onRegenerate(asset.id, newPrompt)}
                            onSendToPixshop={() => {
                                if (asset.imageUrl) {
                                    onStartEditingImage(assetType, asset.id, asset.imageUrl);
                                }
                            }}
                            onDelete={() => onDelete(asset.id)}
                        />
                    ))}
                    {assets.length === 0 && (
                        <p className="text-center text-xs text-gray-500 p-4">No {title.toLowerCase()} created yet.</p>
                    )}
                    <button onClick={(e) => { e.stopPropagation(); onAdd(); }} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 transition-colors text-sm mt-2">
                        <Plus size={16} /> Add {title.slice(0, -1)}
                    </button>
                </div>
            )}
        </div>
    );
};

export const StoryAssetsPanel: React.FC<StoryAssetsPanelProps> = ({ 
    characters, objects,
    onUpdateCharacter, onDeleteCharacter, onAddCharacter,
    onUpdateObject, onDeleteObject, onAddObject,
    onStartEditingImage, flippedAssetId, onFlipAsset,
    onRegenerateCharacter, onRegenerateObject,
    onBackgroundClick, onEditDirectives
}) => {
    return (
        <div className="w-full h-full bg-gray-800/50 border-l border-gray-700 flex flex-col" onClick={onBackgroundClick}>
            <div className="flex justify-between items-center p-3 border-b border-gray-700 flex-shrink-0" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold text-gray-300">Story Assets</h3>
                 <button onClick={onEditDirectives} className="text-gray-500 hover:text-purple-400" title="Edit Mirza's directives for Characters">
                    <SlidersHorizontal size={16} />
                </button>
            </div>
            <div className="flex-grow overflow-y-auto">
                <AssetSection
                    title="Characters"
                    icon={<User size={20} />}
                    assets={characters}
                    assetType="character"
                    onAdd={onAddCharacter}
                    onDelete={onDeleteCharacter}
                    onUpdate={onUpdateCharacter}
                    onRegenerate={onRegenerateCharacter}
                    onStartEditingImage={onStartEditingImage}
                    flippedAssetId={flippedAssetId}
                    onFlipAsset={onFlipAsset}
                />
                <AssetSection
                    title="Objects"
                    icon={<Box size={20} />}
                    assets={objects}
                    assetType="object"
                    onAdd={onAddObject}
                    onDelete={onDeleteObject}
                    onUpdate={onUpdateObject}
                    onRegenerate={onRegenerateObject}
                    onStartEditingImage={onStartEditingImage}
                    flippedAssetId={flippedAssetId}
                    onFlipAsset={onFlipAsset}
                />
            </div>
        </div>
    );
};