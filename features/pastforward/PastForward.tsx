/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, ChangeEvent, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateAlbumImage, generateAlbumCardPrompts } from '../../services/geminiService';
import PolaroidCard from './components/PolaroidCard';
import { AlbumFloatingCard } from './components/AlbumFloatingCard';
import { DraggableCardContainer, DraggableCardBody } from './components/ui/draggable-card';
import { Album, AlbumCard, StoryCharacter, StoryScene } from '../../types';
import { createPortal } from 'react-dom';
import { Plus, LoaderCircle } from 'lucide-react';
// FIX: Import the 'PanInfo' type from 'framer-motion' to resolve a type error in a drag handler.
import type { PanInfo } from 'framer-motion';
import { createAlbumPage } from './lib/albumUtils';
import { ProjectState } from '../../hooks/useProjectPersistence';

const primaryButtonClasses = "font-permanent-marker text-xl text-center text-black bg-yellow-400 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:-rotate-2 hover:bg-yellow-300 shadow-[2px_2px_0px_2px_rgba(0,0,0,0.2)]";
const secondaryButtonClasses = "font-permanent-marker text-xl text-center text-white bg-white/10 backdrop-blur-sm border-2 border-white/80 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:rotate-2 hover:bg-white hover:text-black";

const ALBUM_COLORS = ['#3b82f6', '#ec4899', '#8b5cf6', '#10b981', '#f97316'];
let colorIndex = 0;
const getNextColor = () => {
    const color = ALBUM_COLORS[colorIndex % ALBUM_COLORS.length];
    colorIndex++;
    return color;
};

const NewAlbumModal = ({
    isOpen,
    onClose,
    onCreateAlbum,
}: {
    isOpen: boolean,
    onClose: () => void,
    onCreateAlbum: (title: string, themePrompt: string) => Promise<void>,
}) => {
    const [title, setTitle] = useState('');
    const [theme, setTheme] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState<string|null>(null);
    const modalRoot = document.getElementById('modal-root');

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !theme.trim() || isCreating) return;
        setIsCreating(true);
        setError(null);
        try {
            await onCreateAlbum(title, theme);
            setTitle('');
            setTheme('');
            onClose();
        } catch(err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsCreating(false);
        }
    };
    
    React.useEffect(() => {
        if (!isOpen) {
            setTitle('');
            setTheme('');
            setIsCreating(false);
            setError(null);
        }
    }, [isOpen]);

    if (!isOpen || !modalRoot) return null;

    return createPortal(
        <AnimatePresence>
        {isOpen && (
        // FIX: Add a 'key' prop to the motion.div inside AnimatePresence, which is required for framer-motion to track animated components and resolves errors with animation props like 'initial' and 'animate'.
        <motion.div key="modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleCreate}>
                    <div className="p-6">
                        <h3 className="text-lg font-bold text-purple-400 mb-4">Create New Album</h3>
                        <div className="space-y-4">
                            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Album Title" className="w-full bg-gray-800 p-2 rounded border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"/>
                            <textarea value={theme} onChange={e => setTheme(e.target.value)} placeholder="Album Theme (e.g., 'A day with rare animals')" rows={4} className="w-full bg-gray-800 p-2 rounded border border-gray-600 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"/>
                        </div>
                        {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}
                    </div>
                    <div className="bg-gray-800/50 p-4 flex justify-end">
                        <button type="submit" disabled={isCreating || !title || !theme} className="px-4 py-2 bg-purple-600 rounded font-semibold flex items-center justify-center gap-2 disabled:bg-gray-600 w-full">
                            {isCreating ? <LoaderCircle size={18} className="animate-spin" /> : <Plus size={18} />}
                            Create & Generate Cards
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
        )}
        </AnimatePresence>,
        modalRoot
    );
};

interface PastForwardProps {
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

export const PastForward: React.FC<PastForwardProps> = ({ project, onStateChange }) => {
    const { uploadedImage, albums } = project.pastForwardState;
    const [isGenerating, setIsGenerating] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDownloadingAlbumId, setIsDownloadingAlbumId] = useState<string | null>(null);
    const dragAreaRef = useRef<HTMLDivElement>(null);
    
    const setPastForwardState = (updater: (draft: ProjectState['pastForwardState']) => void) => {
        onStateChange(draft => {
            const pfDraft = { ...draft.pastForwardState };
            updater(pfDraft);
            draft.pastForwardState = pfDraft;
        });
    };
    
    const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setPastForwardState(draft => {
                    draft.uploadedImage = result;
                    // Reset image data for all cards in all albums
                    draft.albums = draft.albums.map(album => ({
                        ...album,
                        isOpen: false, // Close all albums on new image upload
                        cards: album.cards.map(c => ({ ...c, url: undefined, status: 'pending', error: undefined, isFlipped: false }))
                    }));
                });
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    };

    const processCard = async (albumId: string, card: AlbumCard) => {
        if (!uploadedImage) return;
        try {
            const resultUrl = await generateAlbumImage(uploadedImage, card.prompt);
            setPastForwardState(draft => {
                const album = draft.albums.find(a => a.id === albumId);
                if (album) {
                    album.cards = album.cards.map(c => c.id === card.id ? { ...c, status: 'done', url: resultUrl } : c);
                }
            });
        } catch (err) {
            const error = err instanceof Error ? err.message : "An unknown error occurred.";
            setPastForwardState(draft => {
                const album = draft.albums.find(a => a.id === albumId);
                if (album) {
                    album.cards = album.cards.map(c => c.id === card.id ? { ...c, status: 'error', error } : c);
                }
            });
        }
    };

    const handleGenerateClick = async () => {
        if (!uploadedImage) return;
        setIsGenerating(true);
        const processingPromises: Promise<void>[] = [];
        
        albums.forEach(album => {
             album.cards.forEach(card => {
                processingPromises.push(processCard(album.id, card));
            });
        });
        
        await Promise.all(processingPromises);
        setIsGenerating(false);
    };

    const handleRegenerateCard = (albumId: string, cardId: string) => {
        const album = albums.find(a => a.id === albumId);
        const card = album?.cards.find(c => c.id === cardId);
        if (!card) return;
        setPastForwardState(draft => {
            const album = draft.albums.find(a => a.id === albumId);
            if(album) {
                album.cards = album.cards.map(c => c.id === cardId ? { ...c, status: 'pending', isFlipped: false } : c);
            }
        });
        processCard(albumId, card);
    };

    const handleFlipCard = (albumId: string, cardId: string) => {
        setPastForwardState(draft => {
            const album = draft.albums.find(a => a.id === albumId);
            if (album) {
                album.cards = album.cards.map(c => c.id === cardId ? { ...c, isFlipped: !c.isFlipped } : c);
            }
        });
    };
    
    const handleCardPositionChange = (albumId: string, cardId: string, info: PanInfo) => {
        setPastForwardState(draft => {
            const album = draft.albums.find(a => a.id === albumId);
            if (album) {
                 album.cards = album.cards.map(c => c.id === cardId ? { ...c, position: { x: c.position.x + info.offset.x, y: c.position.y + info.offset.y } } : c);
            }
        });
    };
    
    const handleAlbumPositionChange = (albumId: string, info: PanInfo) => {
         setPastForwardState(draft => {
            const album = draft.albums.find(a => a.id === albumId);
            if (album) {
                album.position = { x: album.position.x + info.offset.x, y: album.position.y + info.offset.y };
            }
        });
    };

    const handleReset = () => {
        setPastForwardState(draft => { draft.uploadedImage = null; });
    };
    
    const handleToggleAlbumOpen = (albumId: string) => {
        setPastForwardState(draft => {
            const album = draft.albums.find(a => a.id === albumId);
            if (album) {
                album.isOpen = !album.isOpen;
            }
        });
    };
    
    const handleDeleteAlbum = (albumId: string) => {
        setPastForwardState(draft => {
            draft.albums = draft.albums.filter(a => a.id !== albumId);
        });
    };

    const handleCreateAlbum = async (title: string, themePrompt: string) => {
        const cardPrompts = await generateAlbumCardPrompts(themePrompt);
        const newAlbum: Album = {
            id: `album_${Date.now()}`,
            title,
            themePrompt,
            color: getNextColor(),
            isOpen: false,
            position: { x: 0, y: -200 },
            cards: cardPrompts.map((p, i) => ({
                id: `card_${Date.now()}_${i}`,
                title: p.title,
                prompt: p.prompt,
                status: 'pending',
                position: { x: (Math.random() - 0.5) * 600, y: (Math.random() - 0.5) * 400 + 100 },
                rotation: (Math.random() - 0.5) * 20,
                isFlipped: false
            }))
        };
        setPastForwardState(draft => {
            draft.albums.push(newAlbum);
        });
    };

    const handleDownloadCard = (imageUrl: string, title: string) => {
        if (!imageUrl) return;
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = `${title.replace(/\s+/g, '_')}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDownloadAlbum = async (albumId: string) => {
        const album = albums.find(a => a.id === albumId);
        if (!album || isDownloadingAlbumId) return;

        const imagesToInclude = album.cards
            .filter(card => card.status === 'done' && card.url)
            .reduce((acc, card) => {
                acc[card.title] = card.url!;
                return acc;
            }, {} as Record<string, string>);

        if (Object.keys(imagesToInclude).length === 0) {
            alert('No images have been generated for this album yet.');
            return;
        }

        setIsDownloadingAlbumId(albumId);
        try {
            const albumPageUrl = await createAlbumPage(imagesToInclude);
            const link = document.createElement('a');
            link.href = albumPageUrl;
            link.download = `${album.title.replace(/\s+/g, '_')}_album.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Failed to create album page:', error);
            alert('Sorry, there was an error creating the album download.');
        } finally {
            setIsDownloadingAlbumId(null);
        }
    };

    const handleSendToStory = (imageUrl: string, title: string, prompt: string, target: 'character' | 'scene') => {
        if (!imageUrl) return;
    
        onStateChange(draft => {
            if (target === 'character') {
                const newCharacter: StoryCharacter = {
                    id: `char_${Date.now()}`,
                    name: title,
                    description: `Created from Past Forward album: "${albums.find(a => a.cards.some(c => c.title === title))?.title || 'Unknown Album'}".`,
                    visualPrompt: prompt,
                    imageUrl: imageUrl,
                    isGeneratingImage: false,
                    // FIX: Add missing 'generationError' property to satisfy the StoryCharacter type.
                    generationError: null,
                };
                draft.storyState.characters.push(newCharacter);
            } else { // target === 'scene'
                const newScene: StoryScene = {
                    id: `scene_${Date.now()}`,
                    description: title,
                    visualPrompt: prompt,
                    imageUrl: imageUrl,
                    isGeneratingImage: false,
                    // FIX: Add missing 'generationError' property to satisfy the StoryScene type.
                    generationError: null,
                };
                draft.storyState.scenes.push(newScene);
            }
        });
    
        alert(`Image "${title}" sent to Story Creator as a new ${target}!`);
    };

    return (
        <main className="bg-black text-neutral-200 h-full w-full flex flex-col items-center justify-center p-4 overflow-hidden relative font-mono">
            <div className="absolute top-0 left-0 w-full h-full bg-grid-white/[0.05]"></div>
            
            <NewAlbumModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onCreateAlbum={handleCreateAlbum}
            />

            <div className="z-10 flex flex-col items-center justify-center w-full h-full flex-1 min-h-0">
                <div ref={dragAreaRef} className="absolute inset-0">
                     {albums.map(album => (
                        <React.Fragment key={album.id}>
                            <AlbumFloatingCard
                                album={album}
                                onToggleOpen={() => handleToggleAlbumOpen(album.id)}
                                onDragEnd={(e, info) => handleAlbumPositionChange(album.id, info)}
                                onDelete={() => handleDeleteAlbum(album.id)}
                                onDownloadAlbum={() => handleDownloadAlbum(album.id)}
                                isDownloading={isDownloadingAlbumId === album.id}
                                dragConstraintsRef={dragAreaRef}
                            />
                            <AnimatePresence>
                                {album.isOpen && album.cards.map((card) => (
                                     <DraggableCardContainer key={card.id}>
                                        <DraggableCardBody 
                                            dragConstraintsRef={dragAreaRef} 
                                            onDragEnd={(e, info) => handleCardPositionChange(album.id, card.id, info)} 
                                            initial={{ x: album.position.x, y: album.position.y, scale: 0, opacity: 0 }}
                                            animate={{ x: card.position.x, y: card.position.y, scale: 1, opacity: 1, rotate: card.rotation }}
                                            exit={{ x: album.position.x, y: album.position.y, scale: 0, opacity: 0 }}
                                            transition={{ type: "spring", stiffness: 260, damping: 20 }}
                                        >
                                            <PolaroidCard 
                                                caption={card.title} 
                                                status={card.status} 
                                                imageUrl={card.url} 
                                                error={card.error} 
                                                prompt={card.prompt} 
                                                isFlipped={card.isFlipped} 
                                                onFlip={() => handleFlipCard(album.id, card.id)} 
                                                onRegenerate={() => handleRegenerateCard(album.id, card.id)}
                                                onDownload={() => handleDownloadCard(card.url!, card.title)}
                                                onSendToStory={(target) => handleSendToStory(card.url!, card.title, card.prompt, target)}
                                                borderColor={album.color}
                                            />
                                        </DraggableCardBody>
                                    </DraggableCardContainer>
                                ))}
                            </AnimatePresence>
                        </React.Fragment>
                     ))}
                </div>

                <div className="absolute top-4 text-center">
                    <h1 className="text-6xl md:text-8xl font-caveat font-bold text-neutral-100">Album Creator</h1>
                    <p className="font-permanent-marker text-neutral-300 mt-2 text-xl tracking-wide">Generate yourself through any theme.</p>
                </div>

                {!uploadedImage ? (
                    <div className="flex flex-col items-center z-10">
                        <label htmlFor="file-upload" className="cursor-pointer group transform hover:scale-105 transition-transform duration-300">
                             <div className="w-80 h-[26rem] bg-neutral-100 p-4 pb-16 flex flex-col rounded-md shadow-lg">
                                <div className="w-full bg-neutral-900 shadow-inner flex-grow relative overflow-hidden group/placeholder flex flex-col items-center justify-center text-neutral-500 hover:text-neutral-300 transition-colors duration-300">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    <span className="font-permanent-marker text-xl">Upload Photo</span>
                                </div>
                            </div>
                        </label>
                        <input id="file-upload" type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                    </div>
                ) : (
                    <div className="absolute bottom-4 flex items-center justify-center flex-wrap gap-4 z-20">
                         <button onClick={handleReset} className={secondaryButtonClasses}>New Photo</button>
                         <button onClick={() => setIsModalOpen(true)} className={`${primaryButtonClasses} !bg-purple-600`}>Create Album</button>
                         <button onClick={handleGenerateClick} disabled={isGenerating} className={`${primaryButtonClasses} disabled:bg-gray-500 disabled:cursor-not-allowed`}>
                            {isGenerating ? <LoaderCircle className="animate-spin" /> : 'Generate All'}
                        </button>
                    </div>
                )}
            </div>
        </main>
    );
};
