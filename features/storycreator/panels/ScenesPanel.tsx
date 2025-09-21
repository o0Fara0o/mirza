import React from 'react';
import { StoryScene } from '../../../types';
import { BookOpen, Plus, SlidersHorizontal } from 'lucide-react';
import { FlippableAssetCard } from '../components/FlippableAssetCard';

interface ScenesPanelProps {
    scenes: StoryScene[];
    onUpdateScene: (id: string, fieldOrUpdates: keyof StoryScene | Partial<StoryScene>, value?: any) => void;
    onDelete: (id: string) => void;
    onAddScene: () => void;
    onStartEditingImage: (id: string, imageUrl: string) => void;
    flippedSceneId: string | null;
    onFlipScene: (id: string | null) => void;
    onRegenerateScene: (id: string, newPrompt: string) => void;
    onBackgroundClick: () => void;
    onEditDirectives: () => void;
}

export const ScenesPanel: React.FC<ScenesPanelProps> = ({ 
    scenes, 
    onUpdateScene, 
    onDelete, 
    onAddScene, 
    onStartEditingImage,
    flippedSceneId,
    onFlipScene,
    onRegenerateScene,
    onBackgroundClick,
    onEditDirectives,
}) => {

    return (
        <div className="w-full h-full bg-gray-800/50 border-r border-gray-700 flex flex-col" onClick={onBackgroundClick}>
            <div className="flex justify-between items-center p-3 border-b border-gray-700 flex-shrink-0" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-semibold text-gray-300 flex items-center gap-2">
                    <BookOpen size={20} />
                    Scenes
                </h3>
                <button onClick={onEditDirectives} className="text-gray-500 hover:text-purple-400" title="Edit Mirza's directives for Scenes">
                    <SlidersHorizontal size={16} />
                </button>
            </div>
            <div className="flex-grow overflow-y-auto p-2 flex flex-col gap-2">
                {scenes.map((scene, index) => (
                    <FlippableAssetCard
                        key={scene.id}
                        asset={{...scene, name: `Scene ${index + 1}`}}
                        isFlipped={flippedSceneId === scene.id}
                        onFlip={(e) => {
                            e.stopPropagation();
                            onFlipScene(flippedSceneId === scene.id ? null : scene.id);
                        }}
                        onUpdatePrompt={(newPrompt) => {
                            onUpdateScene(scene.id, 'visualPrompt', newPrompt);
                        }}
                        onRegenerate={(newPrompt) => onRegenerateScene(scene.id, newPrompt)}
                        onSendToPixshop={() => {
                            if (scene.imageUrl) {
                                onStartEditingImage(scene.id, scene.imageUrl);
                            }
                        }}
                        onDelete={() => onDelete(scene.id)}
                    />
                ))}
                 {scenes.length === 0 && (
                    <p className="text-center text-xs text-gray-500 p-4">No scenes created yet.</p>
                )}
            </div>
            <div className="p-2 border-t border-gray-700 flex-shrink-0">
                <button
                    onClick={(e) => { e.stopPropagation(); onAddScene(); }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 transition-colors text-sm"
                >
                    <Plus size={16} /> Add Scene
                </button>
            </div>
        </div>
    );
};