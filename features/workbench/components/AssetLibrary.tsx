import React from 'react';
import { ProjectState } from '../../../hooks/useProjectPersistence';
import { Asset, CharacterAsset, SceneAsset, ImageAsset, ScriptAsset } from '../../../types';
import { User, Image, Film, FileText, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface AssetLibraryProps {
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
    selectedAssetIds: string[];
    onSelectAsset: (id: string | null, multiSelect: boolean) => void;
}

const AssetSection: React.FC<{
    title: string;
    icon: React.ReactNode;
    assets: Asset[];
    onAdd: () => void;
    selectedAssetIds: string[];
    onSelectAsset: (id: string, multiSelect: boolean) => void;
}> = ({ title, icon, assets, onAdd, selectedAssetIds, onSelectAsset }) => (
    <div>
        <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold text-gray-300 flex items-center gap-2">
                {icon}
                {title}
            </h3>
            <button
                onClick={onAdd}
                className="p-1 text-gray-400 hover:text-purple-400"
                title={`Add New ${title.slice(0, -1)}`}
            >
                <Plus size={18} />
            </button>
        </div>
        <div className="space-y-1 max-h-48 overflow-y-auto pr-2">
            {assets.length > 0 ? (
                assets.map(asset => (
                    <motion.div
                        key={asset.id}
                        drag
                        dragSnapToOrigin
                        onDragStart={(e: any) => { // Using `any` due to framer-motion/react type mismatch
                            if (e.dataTransfer) {
                                e.dataTransfer.setData("assetId", asset.id);
                            }
                        }}
                        className={`p-2 rounded-md text-sm truncate cursor-pointer transition-colors
                            ${selectedAssetIds.includes(asset.id) 
                                ? 'bg-purple-800 text-white font-semibold' 
                                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}
                        `}
                        onClick={(e) => onSelectAsset(asset.id, e.shiftKey)}
                    >
                        {asset.name}
                    </motion.div>
                ))
            ) : (
                <p className="text-xs text-gray-600 text-center py-2">No {title.toLowerCase()} yet.</p>
            )}
        </div>
    </div>
);

export const AssetLibrary: React.FC<AssetLibraryProps> = ({ project, onStateChange, selectedAssetIds, onSelectAsset }) => {

    const handleAddAsset = (type: Asset['type']) => {
        const timestamp = Date.now();
        let newAssetId = '';
        onStateChange(draft => {
            if (type === 'character') {
                const newChar: CharacterAsset = {
                    id: `char_${timestamp}`,
                    type: 'character',
                    name: 'New Character',
                    description: '',
                    visualPrompt: '',
                    imageUrl: null,
                    isGeneratingImage: false,
                    generationError: null,
                    timestamp,
                };
                draft.assets.characters.push(newChar);
                newAssetId = newChar.id;
            } else if (type === 'scene') {
                const newScene: SceneAsset = {
                    id: `scene_${timestamp}`,
                    type: 'scene',
                    name: `New Scene`,
                    description: '',
                    visualPrompt: '',
                    imageUrl: null,
                    isGeneratingImage: false,
                    generationError: null,
                    timestamp,
                };
                draft.assets.scenes.push(newScene);
                newAssetId = newScene.id;
            } else if (type === 'image') {
                const newImage: ImageAsset = {
                     id: `img_${timestamp}`,
                    type: 'image',
                    name: `New Image`,
                    description: '',
                    prompt: '',
                    content: '',
                    timestamp,
                };
                 draft.assets.images.push(newImage);
                 newAssetId = newImage.id;
            } else if (type === 'script') {
                 const newScript: ScriptAsset = {
                     id: `script_${timestamp}`,
                    type: 'script',
                    name: `New Script`,
                    description: '',
                    content: '',
                    timestamp,
                    isPlayingAudio: false,
                };
                draft.assets.scripts.push(newScript);
                newAssetId = newScript.id;
            }
        });
        if (newAssetId) {
            onSelectAsset(newAssetId, false);
        }
    };

    return (
        <div className="h-full flex flex-col gap-6 overflow-y-auto">
            <h2 className="text-xl text-purple-400 font-bold">Asset Library</h2>

            <AssetSection
                title="Characters"
                icon={<User size={20} />}
                assets={project.assets.characters}
                onAdd={() => handleAddAsset('character')}
                selectedAssetIds={selectedAssetIds}
                onSelectAsset={onSelectAsset}
            />
            <AssetSection
                title="Scenes"
                icon={<Film size={20} />}
                assets={project.assets.scenes}
                onAdd={() => handleAddAsset('scene')}
                selectedAssetIds={selectedAssetIds}
                onSelectAsset={onSelectAsset}
            />
            <AssetSection
                title="Images"
                icon={<Image size={20} />}
                assets={project.assets.images}
                onAdd={() => handleAddAsset('image')}
                selectedAssetIds={selectedAssetIds}
                onSelectAsset={onSelectAsset}
            />
             <AssetSection
                title="Scripts"
                icon={<FileText size={20} />}
                assets={project.assets.scripts}
                onAdd={() => handleAddAsset('script')}
                selectedAssetIds={selectedAssetIds}
                onSelectAsset={onSelectAsset}
            />
        </div>
    );
};