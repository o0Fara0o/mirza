import React from 'react';
import { Reorder } from 'framer-motion';
import { StoryScene } from '../../../types';
import { FlippableStoryCard } from './FlippableStoryCard';

interface StoryboardProps {
    scenes: StoryScene[];
    onReorder: (newOrder: StoryScene[]) => void;
    flippedStoryCardId: string | null;
    onFlip: (id: string) => void;
    onUpdate: (id:string, updates: Partial<StoryScene>) => void;
    onRegenerateImage: (id: string, newPrompt: string) => void;
    onDelete: (id: string) => void;
    onStartEditingImage: (id: string, imageUrl: string) => void;
    currentlyPlayingSceneId: string | null;
    onPlayAudio: (sceneId: string) => void;
}

export const Storyboard: React.FC<StoryboardProps> = ({
    scenes,
    onReorder,
    flippedStoryCardId,
    onFlip,
    ...rest
}) => {
    // Each card is 20rem wide (w-80), plus a 1rem gap (gap-4)
    const cardWidthWithGap = 21; // in rem
    const minWidth = scenes.length * cardWidthWithGap;

    return (
        <div className="w-full overflow-x-auto pb-4 -ml-4 pl-4">
            <Reorder.Group
                axis="x"
                values={scenes}
                onReorder={onReorder}
                className="flex gap-4"
                style={{ minWidth: `${minWidth}rem` }} 
            >
                {scenes.map((scene, index) => (
                    <Reorder.Item 
                        key={scene.id} 
                        value={scene} 
                        className="w-80 flex-shrink-0 h-full"
                        dragListener={false} // Allow interaction with card content
                    >
                         <div className="w-full h-full" onPointerDown={(e) => {
                            // This allows drag-and-drop to be initiated from anywhere on the card
                            // that isn't an interactive element like a button or textarea.
                             const target = e.target as HTMLElement;
                             if (target.tagName !== 'BUTTON' && target.tagName !== 'TEXTAREA' && target.tagName !== 'A' && target.tagName !== 'INPUT') {
                                 // Let the Reorder.Item handle the pointer event
                             } else {
                                 e.stopPropagation();
                             }
                         }}>
                            <FlippableStoryCard
                                scene={scene}
                                sceneNumber={index + 1}
                                isFlipped={flippedStoryCardId === scene.id}
                                onFlip={(e) => {
                                    e.stopPropagation();
                                    onFlip(flippedStoryCardId === scene.id ? '' : scene.id);
                                }}
                                isPlaying={rest.currentlyPlayingSceneId === scene.id}
                                {...rest}
                            />
                        </div>
                    </Reorder.Item>
                ))}
            </Reorder.Group>
        </div>
    );
};
