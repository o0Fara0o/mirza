import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ProjectState } from '../../hooks/useProjectPersistence';
import { DEFAULT_SYSTEM_PROMPTS } from '../../hooks/useProjectPersistence';
// FIX: The `Partial` utility type is built into TypeScript and does not need to be imported. This removes an incorrect import statement.
import { BraindumpItem, StoryCharacter, StoryScene, StorySystemPrompts, StoryState, GeneratedCharacter, GeneratedScene, StoryObject } from '../../types';
import { Pixshop } from '../pixshop/Pixshop';
import { StoryAssetsPanel } from './panels/StoryAssetsPanel';
import { ScenesPanel } from './panels/ScenesPanel';
import { SystemPromptEditorModal } from './components/SystemPromptEditorModal';
import { Storyboard } from './components/Storyboard';
import { ChevronLeft, ChevronRight, Plus, Trash2, SlidersHorizontal, Bot, Sparkles, FileText, Music, Type, Upload, X } from 'lucide-react';
import { 
    generateImage, 
    generateSynopsisSuggestions, 
    generateStoryOutlineSuggestions, 
    generateCharactersJSONSuggestions, 
    generateScenesJSONSuggestions, 
    generateNarrationSuggestions,
    readFileAsDataURL,
    readFileAsText,
    summarizeTextForCard
} from '../../services/geminiService';
import { SuggestionCard } from './components/SuggestionCard';
import { ImageBraindumpCard } from './components/ImageBraindumpCard';
import { TextFileBraindumpCard } from './components/TextFileBraindumpCard';
import { AudioBraindumpCard } from './components/AudioBraindumpCard';
import { motion, AnimatePresence } from 'framer-motion';

interface StoryCreatorProps {
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

const StorySection: React.FC<{ title: string, onEditPrompt?: () => void, children: React.ReactNode }> = ({ title, onEditPrompt, children }) => (
    <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 space-y-2">
        <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-300">{title}</h3>
            {onEditPrompt && (
                <button onClick={onEditPrompt} className="text-gray-500 hover:text-purple-400" title={`Edit Mirza's directives for ${title}`}>
                    <SlidersHorizontal size={16} />
                </button>
            )}
        </div>
        {children}
    </div>
);

const LoadingSuggestions: React.FC<{ text: string }> = ({ text }) => (
    <div className="flex items-center justify-center gap-2 text-sm text-cyan-400/80 p-4 bg-gray-900/30 rounded-md">
        <Bot size={16} className="animate-pulse" />
        <span className="font-semibold">{text}</span>
    </div>
);

export const StoryCreator: React.FC<StoryCreatorProps> = ({ project, onStateChange }) => {
    const { storyState, pixshopState } = project;
    
    const [editingImage, setEditingImage] = useState<{ type: 'character' | 'scene' | 'object'; id: string; imageUrl: string } | null>(null);
    const [flippedAssetId, setFlippedAssetId] = useState<string | null>(null);
    const [flippedStoryCardId, setFlippedStoryCardId] = useState<string | null>(null);
    const [currentlyPlayingSceneId, setCurrentlyPlayingSceneId] = useState<string | null>(null);
    
    const [isScenesPanelOpen, setScenesPanelOpen] = useState(true);
    const [isAssetsPanelOpen, setAssetsPanelOpen] = useState(true);
    const [editingPromptKey, setEditingPromptKey] = useState<keyof StorySystemPrompts | null>(null);
    const [loadingStates, setLoadingStates] = useState({
        synopsis: false, outline: false, characters: false, scenes: false, narration: false
    });

    const fileInputRef = useRef<HTMLInputElement>(null);

     // Cleanup speech synthesis on unmount
    useEffect(() => {
        return () => {
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
        };
    }, []);

    const setStoryState = useCallback((updater: (draft: ProjectState['storyState']) => void) => {
        onStateChange(draft => {
            const storyDraft = { ...draft.storyState };
            updater(storyDraft);
            draft.storyState = storyDraft;
        });
    }, [onStateChange]);

    const handleGenerateNextStep = useCallback(async () => {
        const { braindump, synopsis, outline, characters, scenes, narration, pendingSuggestions } = storyState;
        if (pendingSuggestions || Object.values(loadingStates).some(Boolean)) return;
    
        const safeCall = async (key: keyof typeof loadingStates, generator: () => Promise<any[]>, type: StoryState['pendingSuggestions']['type']) => {
            setLoadingStates(s => ({ ...s, [key]: true }));
            try {
                const suggestions = await generator();
                setStoryState(d => { d.pendingSuggestions = { type, suggestions }; });
            } catch (e) { 
                console.error(`Failed to generate suggestions for ${type}:`, e);
            } finally {
                setLoadingStates(s => ({ ...s, [key]: false }));
            }
        };

        const combinedBraindump = braindump.map(item => {
            if (item.type === 'text') return item.content;
            if (item.type === 'image') return `[IMAGE: ${item.description}]`;
            if (item.type === 'text_file') return `[TEXT FILE: ${item.filename}]\n${item.summary}`;
            return `[${item.type.toUpperCase()} FILE: ${'filename' in item ? item.filename : ''}]`;
        }).join('\n\n---\n\n');

        if (!combinedBraindump) return;

        if (!synopsis) {
            await safeCall('synopsis', () => generateSynopsisSuggestions(combinedBraindump), 'synopsis');
        } else if (outline.length === 0) {
            await safeCall('outline', () => generateStoryOutlineSuggestions(synopsis), 'outline');
        } else if (outline.length > 0 && !narration) {
            if (characters.length === 0) {
                await safeCall('characters', () => generateCharactersJSONSuggestions(outline), 'characters');
            } else if (scenes.length === 0) {
                await safeCall('scenes', () => generateScenesJSONSuggestions(outline, characters), 'scenes');
            } else {
                await safeCall('narration', () => generateNarrationSuggestions(outline, characters, scenes), 'narration');
            }
        }
    }, [storyState, loadingStates, setStoryState]);

    const handleStartOver = () => {
        setStoryState(draft => {
            draft.braindump = [];
            draft.synopsis = '';
            draft.outline = [];
            draft.characters = [];
            draft.objects = [];
            draft.scenes = [];
            draft.narration = '';
            draft.pendingSuggestions = null;
            draft.videoUrl = null;
            draft.selectedStartImageForVideo = null;
        });
        setLoadingStates({ synopsis: false, outline: false, characters: false, scenes: false, narration: false });
    };

    const handleSelectSuggestion = useCallback((suggestion: any) => {
        const type = storyState.pendingSuggestions?.type;
        if (!type) return;

        setStoryState(draft => {
            if (type === 'synopsis') {
                draft.synopsis = suggestion as string;
            } else if (type === 'narration') {
                draft.narration = suggestion as string;
            } else if (type === 'outline') {
                draft.outline = (suggestion as any[]).map((item: any) => ({
                    id: `outline_${Date.now()}_${Math.random()}`,
                    title: item.title || 'Untitled Chapter',
                    summary: item.summary || ''
                }));
            } else if (type === 'characters') {
                const charactersPayload = suggestion as GeneratedCharacter[];
                if (!Array.isArray(charactersPayload)) return;

                const newCharacters: StoryCharacter[] = charactersPayload.map((c) => ({
                    id: `char_${Date.now()}_${c.name.replace(/\s+/g, '')}`,
                    name: c.name,
                    description: c.description,
                    visualPrompt: c.visualPrompt,
                    imageUrl: null, isGeneratingImage: true, generationError: null,
                }));

                draft.characters = newCharacters;
                
                newCharacters.forEach(char => {
                    if (char.visualPrompt) {
                         generateImage(char.visualPrompt).then(imageUrl => {
                            setStoryState(p => {
                                const charToUpdate = p.characters.find(c => c.id === char.id);
                                if (charToUpdate) {
                                    charToUpdate.imageUrl = imageUrl;
                                    charToUpdate.isGeneratingImage = false;
                                }
                            });
                        }).catch(err => {
                             setStoryState(p => {
                                const charToUpdate = p.characters.find(c => c.id === char.id);
                                if (charToUpdate) {
                                    charToUpdate.isGeneratingImage = false;
                                    charToUpdate.generationError = err instanceof Error ? err.message : "Failed";
                                }
                            });
                        });
                    } else {
                        setStoryState(p => {
                            const charToUpdate = p.characters.find(c => c.id === char.id);
                            if (charToUpdate) charToUpdate.isGeneratingImage = false;
                        });
                    }
                });

            } else if (type === 'scenes') {
                const scenesPayload = suggestion as GeneratedScene[];
                if (!Array.isArray(scenesPayload)) return;

                const newScenes: StoryScene[] = scenesPayload.map((s, i) => ({
                    id: `scene_${Date.now()}_${i}`,
                    description: s.description,
                    visualPrompt: s.visualPrompt,
                    imageUrl: null, isGeneratingImage: true, generationError: null,
                }));
                draft.scenes = newScenes;

                newScenes.forEach(scene => {
                    if (scene.visualPrompt) {
                        generateImage(scene.visualPrompt).then(imageUrl => {
                             setStoryState(p => {
                                const sceneToUpdate = p.scenes.find(s => s.id === scene.id);
                                if (sceneToUpdate) {
                                    sceneToUpdate.imageUrl = imageUrl;
                                    sceneToUpdate.isGeneratingImage = false;
                                }
                            });
                        }).catch(err => {
                            setStoryState(p => {
                                const sceneToUpdate = p.scenes.find(s => s.id === scene.id);
                                if (sceneToUpdate) {
                                    sceneToUpdate.isGeneratingImage = false;
                                    sceneToUpdate.generationError = err instanceof Error ? err.message : "Failed";
                                }
                            });
                        });
                    } else {
                         setStoryState(p => {
                            const sceneToUpdate = p.scenes.find(s => s.id === scene.id);
                            if (sceneToUpdate) sceneToUpdate.isGeneratingImage = false;
                        });
                    }
                });
            }
            
            draft.pendingSuggestions = null;
        });
    }, [storyState.pendingSuggestions, setStoryState, onStateChange]);
    
     const renderSuggestions = () => {
        if (!storyState.pendingSuggestions) return null;
        const { type, suggestions } = storyState.pendingSuggestions;
        if (!suggestions || suggestions.length === 0) return null;
        
        const renderContent = (suggestion: any) => {
            if (type === 'synopsis' || type === 'narration') return <p className="text-sm text-gray-400 whitespace-pre-wrap">{suggestion.substring(0, 200)}{suggestion.length > 200 ? '...' : ''}</p>;
            if (type === 'outline') return <ul className="list-disc list-inside text-sm text-gray-400 space-y-1">{suggestion.map((o: any, i: number) => <li key={i} className="truncate">{o.title}</li>)}</ul>;
            if (type === 'characters') return <ul className="list-disc list-inside text-sm text-gray-400 space-y-1">{suggestion.map((item: GeneratedCharacter) => <li key={item.name} className="truncate">{item.name}</li>)}</ul>;
            if (type === 'scenes') return <ul className="list-disc list-inside text-sm text-gray-400 space-y-1">{suggestion.map((item: GeneratedScene, i: number) => <li key={i} className="truncate">{item.description}</li>)}</ul>;
            return null;
        }

        return (
             <div className="mt-2 space-y-2">
                <AnimatePresence>
                    <motion.div className="grid grid-cols-1 md:grid-cols-2 gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        {suggestions.map((suggestion, index) => (
                            <SuggestionCard key={index} onSelect={() => handleSelectSuggestion(suggestion)}>
                                {renderContent(suggestion)}
                            </SuggestionCard>
                        ))}
                    </motion.div>
                </AnimatePresence>
             </div>
        );
    };

    const handleStartEditingImage = (type: 'character' | 'scene' | 'object', id: string, imageUrl: string) => {
        onStateChange(draft => { draft.pixshopState = { history: [], historyIndex: -1 }; });
        setEditingImage({ type, id, imageUrl });
    };

    const handleFinishEditingImage = () => {
        const latestImage = project.pixshopState.history[project.pixshopState.historyIndex];
        if (latestImage && editingImage) {
            setStoryState(draft => {
                if (editingImage.type === 'character') {
                    const char = draft.characters.find(c => c.id === editingImage.id);
                    if (char) char.imageUrl = latestImage;
                } else if (editingImage.type === 'scene') {
                    const scene = draft.scenes.find(s => s.id === editingImage.id);
                    if (scene) scene.imageUrl = latestImage;
                } else {
                    const obj = draft.objects.find(o => o.id === editingImage.id);
                    if (obj) obj.imageUrl = latestImage;
                }
            });
        }
        setEditingImage(null);
    };

    // Generic Asset Handlers
    const handleAddAsset = (type: 'character' | 'object' | 'scene') => {
        setStoryState(draft => {
            if (type === 'character') {
                draft.characters.push({ id: `char_${Date.now()}`, name: 'New Character', description: '', visualPrompt: '', imageUrl: null, isGeneratingImage: false, generationError: null });
            } else if (type === 'object') {
                draft.objects.push({ id: `obj_${Date.now()}`, name: 'New Object', description: '', visualPrompt: '', imageUrl: null, isGeneratingImage: false, generationError: null });
            } else {
                draft.scenes.push({ id: `scene_${Date.now()}`, description: 'A new scene', visualPrompt: '', imageUrl: null, isGeneratingImage: false, generationError: null });
            }
        });
    };

    const handleUpdateAssetField = (type: 'character' | 'object' | 'scene', id: string, field: string, value: any) => {
        setStoryState(draft => {
            const collection = type === 'character' ? draft.characters : type === 'object' ? draft.objects : draft.scenes;
            const asset = collection.find(a => a.id === id);
            if (asset) { (asset as any)[field] = value; }
        });
    };
    
    const handleUpdateScene = (id: string, updates: Partial<StoryScene>) => {
        setStoryState(draft => {
            const scene = draft.scenes.find(s => s.id === id);
            if (scene) {
                Object.assign(scene, updates);
            }
        });
    };
    
    const handleDeleteAsset = (type: 'character' | 'object' | 'scene', id: string) => {
        setStoryState(draft => {
            if (type === 'character') draft.characters = draft.characters.filter(a => a.id !== id);
            else if (type === 'object') draft.objects = draft.objects.filter(a => a.id !== id);
            else draft.scenes = draft.scenes.filter(a => a.id !== id);
        });
    };

    const handleRegenerateAssetImage = async (type: 'character' | 'object' | 'scene', id: string, newPrompt: string) => {
        setStoryState(draft => {
            const collection = type === 'character' ? draft.characters : type === 'object' ? draft.objects : draft.scenes;
            const asset = collection.find(a => a.id === id);
            if (asset) {
                asset.visualPrompt = newPrompt;
                asset.isGeneratingImage = true;
                asset.generationError = null;
            }
        });
        setFlippedAssetId(null);
        if (type === 'scene') setFlippedStoryCardId(null);
        
        try {
            const imageUrl = await generateImage(newPrompt);
            setStoryState(draft => {
                const collection = type === 'character' ? draft.characters : type === 'object' ? draft.objects : draft.scenes;
                const asset = collection.find(a => a.id === id);
                if (asset) asset.imageUrl = imageUrl;
            });
        } catch (err) {
            setStoryState(draft => {
                const collection = type === 'character' ? draft.characters : type === 'object' ? draft.objects : draft.scenes;
                const asset = collection.find(a => a.id === id);
                if (asset) asset.generationError = err instanceof Error ? err.message : "Regeneration failed.";
            });
        } finally {
            setStoryState(draft => {
                const collection = type === 'character' ? draft.characters : type === 'object' ? draft.objects : draft.scenes;
                const asset = collection.find(a => a.id === id);
                if (asset) asset.isGeneratingImage = false;
            });
        }
    };
    
    // Braindump Handlers
    const handleAddBraindumpItem = (item: BraindumpItem) => setStoryState(d => { d.braindump.push(item); });
    const handleUpdateBraindumpItem = (id: string, updates: Partial<BraindumpItem>) => {
        setStoryState(d => {
            const index = d.braindump.findIndex(item => item.id === id);
            if (index !== -1) {
                d.braindump[index] = { ...d.braindump[index], ...updates } as BraindumpItem;
            }
        });
    };
    const handleDeleteBraindumpItem = (id: string) => setStoryState(d => { d.braindump = d.braindump.filter(item => item.id !== id); });

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const fileType = file.type.split('/')[0];
        const id = `file_${Date.now()}`;
        
        if (fileType === 'image') {
            const dataUrl = await readFileAsDataURL(file);
            handleAddBraindumpItem({ type: 'image', id, filename: file.name, dataUrl, mimeType: file.type, description: '', isGeneratingDescription: false, separationPlan: null });
        } else if (fileType === 'audio') {
            const dataUrl = await readFileAsDataURL(file);
            handleAddBraindumpItem({ type: 'audio', id, filename: file.name, dataUrl });
        } else if (file.type === 'text/plain') {
            const content = await readFileAsText(file);
            const newItem: BraindumpItem = { type: 'text_file', id, filename: file.name, content, summary: '...', isGeneratingSummary: true };
            handleAddBraindumpItem(newItem);
            summarizeTextForCard(content).then(summary => {
                handleUpdateBraindumpItem(id, { summary, isGeneratingSummary: false });
            }).catch(() => {
                handleUpdateBraindumpItem(id, { summary: 'Could not generate summary.', isGeneratingSummary: false });
            });
        }
        if(fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleReorderScenes = (newOrder: StoryScene[]) => {
        setStoryState(d => {
            d.scenes = newOrder;
        });
    };

    const handlePlayAudioToggle = (sceneId: string) => {
        const scene = storyState.scenes.find(s => s.id === sceneId);
        if (!scene) return;

        if (currentlyPlayingSceneId === sceneId) {
            window.speechSynthesis.cancel();
            setCurrentlyPlayingSceneId(null);
            return;
        }

        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }

        const utterance = new SpeechSynthesisUtterance(scene.description);
        utterance.onstart = () => setCurrentlyPlayingSceneId(sceneId);
        utterance.onend = () => setCurrentlyPlayingSceneId(null);
        utterance.onerror = (e) => {
            console.error("SpeechSynthesis Error:", e);
            setCurrentlyPlayingSceneId(null);
        };
        window.speechSynthesis.speak(utterance);
    };

    const isAnythingLoading = Object.values(loadingStates).some(Boolean);
    const getNextStepName = () => {
        if (!storyState.synopsis) return 'Synopsis';
        if (storyState.outline.length === 0) return 'Outline';
        if (storyState.characters.length === 0) return 'Characters';
        if (storyState.scenes.length === 0) return 'Scenes';
        return 'Narration';
    };
    const canContinue = storyState.braindump.length > 0 && !storyState.pendingSuggestions && !isAnythingLoading;
    const isStoryFinished = !!storyState.narration;

    if (editingImage) {
        return <Pixshop initialImageUrl={editingImage.imageUrl} pixshopState={pixshopState} onStateChange={(newState) => onStateChange(draft => { draft.pixshopState = newState; })} onExit={handleFinishEditingImage} />;
    }

    return (
        <div className="flex h-full overflow-hidden bg-gray-900">
            <aside className={`flex-shrink-0 h-full transition-all duration-300 ease-in-out ${isScenesPanelOpen ? 'w-1/4' : 'w-0'}`}>
                <div className="w-full h-full overflow-hidden">
                    <ScenesPanel scenes={storyState.scenes} onUpdateScene={(id, field, val) => handleUpdateAssetField('scene', id, field as string, val)} onDelete={(id) => handleDeleteAsset('scene', id)} onAddScene={() => handleAddAsset('scene')} onStartEditingImage={(id, url) => handleStartEditingImage('scene', id, url)} flippedSceneId={flippedAssetId} onFlipScene={(id) => setFlippedAssetId(id)} onRegenerateScene={(id, p) => handleRegenerateAssetImage('scene', id, p)} onBackgroundClick={() => setFlippedAssetId(null)} onEditDirectives={() => setEditingPromptKey('scenes')} />
                </div>
            </aside>

            <div className="flex-grow flex-shrink flex flex-col min-w-0 h-full overflow-hidden relative">
                 <button onClick={() => setScenesPanelOpen(p => !p)} className="absolute top-1/2 -translate-y-1/2 -left-0 z-20 h-12 w-6 bg-gray-800 hover:bg-purple-600 text-gray-400 hover:text-white transition-all duration-300 flex items-center justify-center rounded-r-lg focus:outline-none focus:ring-2 ring-offset-2 ring-offset-gray-900 ring-purple-500 group" title={isScenesPanelOpen ? "Collapse scenes panel" : "Expand scenes panel"}>
                    <ChevronLeft size={18} className={`transition-transform duration-300 ${!isScenesPanelOpen ? 'rotate-180' : ''}`} />
                </button>

                <header className="flex-shrink-0 p-4 flex justify-between items-center border-b border-gray-800 bg-gray-900/50">
                    <div className="text-center flex-grow">
                         <h2 className="text-xl font-bold text-gray-300">Mirza Story Creator</h2>
                         <p className="text-sm text-gray-500">Your AI co-writer for building stories.</p>
                    </div>
                    <button onClick={handleStartOver} className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-400 p-2 rounded-md hover:bg-red-900/20 transition-colors">
                        <Trash2 size={16} /> Start Over
                    </button>
                </header>
                
                <div className="flex-grow overflow-y-auto p-4 md:p-8 space-y-8" onClick={() => setFlippedAssetId(null)}>
                    
                    <StorySection title="Braindump">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {storyState.braindump.map(item => (
                                <div key={item.id} className="relative group aspect-video">
                                    {item.type === 'text' && <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 h-full"><p className="text-sm text-gray-300 whitespace-pre-wrap">{item.content}</p></div>}
                                    {item.type === 'image' && <ImageBraindumpCard image={item} onUpdate={handleUpdateBraindumpItem} setStoryState={setStoryState} />}
                                    {/* FIX: The component expects props to be spread from the `item` object, not passed within a single `item` prop. This change resolves the type error. */}
                                    {item.type === 'text_file' && <TextFileBraindumpCard {...item} />}
                                    {/* FIX: The component's props (`filename`, `dataUrl`) are now correctly passed by spreading the `item` object, resolving a type mismatch. */}
                                    {item.type === 'audio' && <AudioBraindumpCard {...item} />}
                                    <button onClick={() => handleDeleteBraindumpItem(item.id)} className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"><X size={12}/></button>
                                </div>
                            ))}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-4">
                            <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />
                            <button onClick={() => handleAddBraindumpItem({ type: 'text', id: `text_${Date.now()}`, content: ''})} className="flex items-center gap-2 text-xs py-1 px-3 bg-gray-700 rounded-full hover:bg-gray-600"><Type size={14}/>Add Text Note</button>
                            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 text-xs py-1 px-3 bg-gray-700 rounded-full hover:bg-gray-600"><Upload size={14}/>Upload File</button>
                        </div>
                    </StorySection>

                    {!isStoryFinished && (
                        <div className="text-center">
                            <button onClick={handleGenerateNextStep} disabled={!canContinue} className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors flex items-center gap-2 mx-auto">
                                <Sparkles size={18} />
                                Continue to {getNextStepName()}
                            </button>
                        </div>
                    )}

                    {storyState.synopsis || loadingStates.synopsis || storyState.pendingSuggestions?.type === 'synopsis' ? (
                        <StorySection title="Synopsis" onEditPrompt={() => setEditingPromptKey('synopsis')}>
                            {loadingStates.synopsis && <LoadingSuggestions text="Mirza is drafting a synopsis..." />}
                            {storyState.pendingSuggestions?.type === 'synopsis' ? renderSuggestions() : <p className="text-sm text-gray-300 whitespace-pre-wrap">{storyState.synopsis}</p>}
                        </StorySection>
                    ) : null}

                    {storyState.outline.length > 0 || loadingStates.outline || storyState.pendingSuggestions?.type === 'outline' ? (
                        <StorySection title="Story Outline" onEditPrompt={() => setEditingPromptKey('outline')}>
                            {loadingStates.outline && <LoadingSuggestions text="Mirza is outlining the plot..." />}
                            {storyState.pendingSuggestions?.type === 'outline' ? renderSuggestions() : 
                                <ul className="space-y-2 list-decimal list-inside">
                                    {storyState.outline.map(item => (
                                        <li key={item.id} className="text-sm text-gray-300"><strong className="font-semibold">{item.title}:</strong> {item.summary}</li>
                                    ))}
                                </ul>
                            }
                        </StorySection>
                    ) : null }
                    
                    {storyState.characters.length > 0 || loadingStates.characters || storyState.pendingSuggestions?.type === 'characters' ? (
                        <StorySection title="Characters" onEditPrompt={() => setEditingPromptKey('characters')}>
                            {loadingStates.characters && <LoadingSuggestions text="Mirza is designing characters..." />}
                            {storyState.pendingSuggestions?.type === 'characters' ? renderSuggestions() : <p className="text-sm text-gray-400">Characters generated. See them in the Story Assets panel on the right.</p>}
                        </StorySection>
                    ) : null}

                    {storyState.scenes.length > 0 || loadingStates.scenes || storyState.pendingSuggestions?.type === 'scenes' ? (
                        <StorySection title="Storyboard" onEditPrompt={() => setEditingPromptKey('scenes')}>
                            {loadingStates.scenes && <LoadingSuggestions text="Mirza is creating key scenes..." />}
                            {storyState.pendingSuggestions?.type === 'scenes' ? renderSuggestions() :
                                (storyState.scenes.length > 0 ? (
                                    <>
                                        <p className="text-sm text-gray-400 mb-4">Your story is coming to life. Drag and drop the scenes below to reorder your narrative.</p>
                                        <Storyboard
                                            scenes={storyState.scenes}
                                            onReorder={handleReorderScenes}
                                            flippedStoryCardId={flippedStoryCardId}
                                            onFlip={(id) => setFlippedStoryCardId(id || null)}
                                            onUpdate={handleUpdateScene}
                                            onRegenerateImage={(id, p) => handleRegenerateAssetImage('scene', id, p)}
                                            onDelete={(id) => handleDeleteAsset('scene', id)}
                                            onStartEditingImage={(id, url) => handleStartEditingImage('scene', id, url)}
                                            currentlyPlayingSceneId={currentlyPlayingSceneId}
                                            onPlayAudio={handlePlayAudioToggle}
                                        />
                                    </>
                                ) : null)
                            }
                        </StorySection>
                    ) : null}

                    {storyState.narration || loadingStates.narration || storyState.pendingSuggestions?.type === 'narration' ? (
                        <StorySection title="Narration" onEditPrompt={() => setEditingPromptKey('narration')}>
                            {loadingStates.narration && <LoadingSuggestions text="Mirza is writing the final narration..." />}
                            {storyState.pendingSuggestions?.type === 'narration' ? renderSuggestions() : <p className="text-sm text-gray-300 whitespace-pre-wrap">{storyState.narration}</p>}
                        </StorySection>
                    ) : null}
                    
                </div>

                <button onClick={() => setAssetsPanelOpen(p => !p)} className="absolute top-1/2 -translate-y-1/2 -right-0 z-20 h-12 w-6 bg-gray-800 hover:bg-purple-600 text-gray-400 hover:text-white transition-all duration-300 flex items-center justify-center rounded-l-lg focus:outline-none focus:ring-2 ring-offset-2 ring-offset-gray-900 ring-purple-500 group" title={isAssetsPanelOpen ? "Collapse assets panel" : "Expand assets panel"}>
                    <ChevronRight size={18} className={`transition-transform duration-300 ${isAssetsPanelOpen ? 'rotate-180' : ''}`} />
                </button>
            </div>
            
            <aside className={`flex-shrink-0 h-full transition-all duration-300 ease-in-out ${isAssetsPanelOpen ? 'w-1/4' : 'w-0'}`}>
                <div className="w-full h-full overflow-hidden">
                    <StoryAssetsPanel characters={storyState.characters} objects={storyState.objects} onUpdateCharacter={(id, f, v) => handleUpdateAssetField('character', id, f as string, v)} onDeleteCharacter={(id) => handleDeleteAsset('character', id)} onAddCharacter={() => handleAddAsset('character')} onUpdateObject={(id, f, v) => handleUpdateAssetField('object', id, f as string, v)} onDeleteObject={(id) => handleDeleteAsset('object', id)} onAddObject={() => handleAddAsset('object')} onStartEditingImage={handleStartEditingImage} flippedAssetId={flippedAssetId} onFlipAsset={(id) => setFlippedAssetId(id)} onRegenerateCharacter={(id, p) => handleRegenerateAssetImage('character', id, p)} onRegenerateObject={(id, p) => handleRegenerateAssetImage('object', id, p)} onBackgroundClick={() => setFlippedAssetId(null)} onEditDirectives={() => setEditingPromptKey('characters')} />
                </div>
            </aside>
            
            {editingPromptKey && (
                <SystemPromptEditorModal isOpen={!!editingPromptKey} onClose={() => setEditingPromptKey(null)} title={(editingPromptKey as string).charAt(0).toUpperCase() + (editingPromptKey as string).slice(1)} prompt={storyState.systemPrompts[editingPromptKey]} defaultPrompt={DEFAULT_SYSTEM_PROMPTS[editingPromptKey]} onSave={(newPrompt) => setStoryState(draft => { draft.systemPrompts[editingPromptKey as keyof StorySystemPrompts] = newPrompt; })} onReset={() => setStoryState(draft => { draft.systemPrompts[editingPromptKey as keyof StorySystemPrompts] = DEFAULT_SYSTEM_PROMPTS[editingPromptKey as keyof StorySystemPrompts]; })} />
            )}
        </div>
    );
};