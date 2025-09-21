import { useState, useEffect, useCallback, useRef } from 'react';
import { 
    Task, 
    PixshopState, 
    Interaction, 
    Album, 
    AlbumCard, 
    VoiceCreatorState,
    CharacterAsset,
    SceneAsset,
    ImageAsset,
    ScriptAsset,
    WorkbenchNode,
    WorkbenchEdge,
    StoryState,
    StudioAsset,
    PromptCard,
    StorySystemPrompts
} from '../types';
import { 
    getStoredDirectoryHandle, 
    selectAndStoreDirectoryHandle, 
    saveProjectToDirectory, 
    loadProjectFromDirectory,
    saveProjectToIndexedDB,
    loadProjectFromIndexedDB
} from '../services/fileSystemService';
import { sparkyImageUrl, scene1ImageUrl, scene2ImageUrl, scene3ImageUrl } from '../assets/exampleImages';

export interface ProjectState {
    tasks: Task[];
    
    // NEW: Central Asset Library
    assets: {
        characters: CharacterAsset[];
        scenes: SceneAsset[];
        images: ImageAsset[];
        scripts: ScriptAsset[];
    };
    
    // NEW: Workbench state
    workbench: {
        nodes: WorkbenchNode[];
        edges: WorkbenchEdge[];
    };

    pixshopResultUrl: string | null;
    pixshopState: PixshopState;
    
    videoGenPrompt: string;
    videoGenImageDataUrl: string | null;
    
    interactions: Interaction[];
    textModel: string;
    textSystemPrompt: string;

    imageSystemPrompt: string;

    pastForwardState: {
        uploadedImage: string | null;
        albums: Album[];
    };

    voiceCreatorState: VoiceCreatorState;

    // DEPRECATED / RE-ADDED PROPERTIES FOR OLD COMPONENTS
    fusionInitialPrompt: string | null;
    objectImageUrl: string | null;
    objectHistory: string[];
    fusionResultUrl: string | null;
    sceneImageUrl: string | null;
    studioAssets: StudioAsset[];
    promptCards: PromptCard[];
    storyState: StoryState;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const ALBUM_COLORS = ['#3b82f6', '#ec4899', '#8b5cf6', '#10b981', '#f97316'];

export const DEFAULT_SYSTEM_PROMPTS: StorySystemPrompts = {
    synopsis: "You are Mirza, an expert storyteller and screenwriter. Based on the user's braindump, generate a compelling, one-paragraph story synopsis. The synopsis should establish the main character, the central conflict, and the story's stakes. It should be concise and engaging.",
    outline: "You are Mirza, an expert storyteller. Based on the synopsis, generate a 3-act story outline. For each act, provide a title and a brief summary of the key plot points. The outline should provide a clear narrative structure.",
    characters: "You are Mirza, a master character designer. Based on the story outline, generate a list of 2-3 key characters. For each character, provide a name, a one-sentence description of their personality and role in the story, and a detailed visual prompt for an AI image generator to create their portrait.",
    scenes: "You are Mirza, a visionary director. Based on the story outline and characters, generate a list of 3-5 key scenes. For each scene, provide a detailed description of the action and dialogue, and a detailed visual prompt for an AI image generator to create the scene's illustration.",
    narration: "You are Mirza, a master narrator. Based on all the provided story elements (synopsis, outline, characters, scenes), write a complete, engaging narration for the story. The narration should be suitable for a voiceover, with vivid descriptions and compelling pacing."
};

const defaultAlbumsFactory = (): Omit<Album, 'position' | 'isOpen' | 'color'>[] => {
    const createCard = (id: string, title: string, prompt: string): AlbumCard => ({
        id, title, prompt, status: 'pending', position: { x: (Math.random() - 0.5) * 600, y: (Math.random() - 0.5) * 400 + 100 }, rotation: (Math.random() - 0.5) * 20, isFlipped: false
    });
    return [
        { id: 'album_1', title: 'Tour of Isfahan', themePrompt: 'A person on a historical tour of Isfahan, Iran, visiting its most famous landmarks.', cards: [
            createCard('c1_1', 'Naqsh-e Jahan Square', 'The person from the photo visiting the Naqsh-e Jahan Square in Isfahan, with its grand mosques and palaces. Style: vibrant travel photograph.'),
            createCard('c1_2', 'Khaju Bridge at Sunset', 'The person from the photo walking across the historic Khaju Bridge in Isfahan at sunset. Style: peaceful, contemplative photo.'),
            createCard('c1_3', 'Chehel Sotoun Palace', 'The person from the photo admiring the reflection of the Chehel Sotoun Palace in its long pool. Style: high-detail, realistic.'),
        ]},
    ];
};

const getDefaultProjectState = (): ProjectState => ({
    tasks: [],
    assets: {
        characters: [],
        scenes: [],
        images: [],
        scripts: [],
    },
    workbench: {
        nodes: [],
        edges: [],
    },
    pixshopResultUrl: null,
    pixshopState: { history: [], historyIndex: -1 },
    videoGenPrompt: '',
    videoGenImageDataUrl: null,
    interactions: [],
    textModel: 'gemini-2.5-flash',
    textSystemPrompt: '',
    imageSystemPrompt: '',
    pastForwardState: {
        uploadedImage: null,
        albums: defaultAlbumsFactory().map((album, index) => ({
            ...album,
            position: { x: (index - 1) * 350, y: 0 },
            isOpen: false,
            color: ALBUM_COLORS[index % ALBUM_COLORS.length],
        }))
    },
    voiceCreatorState: {
        selectedTtsModel: 'flash',
        selectedCharacter: '',
        selectedRole: '',
        selectedMood: '',
        selectedStyle: '',
        characterImageUrl: '',
        isGeneratingImage: false,
        imageGenerationError: null,
        isConnecting: false,
        isPlaying: false,
        isListening: false,
    },
    // DEPRECATED / RE-ADDED PROPERTIES
    fusionInitialPrompt: null,
    objectImageUrl: null,
    objectHistory: [],
    fusionResultUrl: null,
    sceneImageUrl: sparkyImageUrl,
    studioAssets: [],
    promptCards: [
        { id: 'card_1', title: 'The Discovery', description: 'A small bot finds a glowing plant.', prompt: 'A small, charming, four-legged maintenance bot discovers a glowing, otherworldly plant in a hidden, dusty compartment of a spaceship. The bot\'s single eye is wide with wonder. Cinematic lighting, high detail.', imageUrl: scene1ImageUrl },
        { id: 'card_2', title: 'Sudden Danger', description: 'The bot protects its discovery.', prompt: 'The small maintenance bot shields the glowing plant with its body as sparks and debris fall from a damaged ceiling conduit. The scene is chaotic and dangerous, with motion blur on the falling sparks. The bot looks determined and protective.', imageUrl: scene2ImageUrl },
        { id: 'card_3', title: 'A New Sanctuary', description: 'A safe place with a view.', prompt: 'In the ship\'s quiet observatory, the small maintenance bot has placed the glowing plant by the large window. The bot watches as the plant\'s light mingles with the starlight from the nebula outside. Peaceful, awe-inspiring scene.', imageUrl: scene3ImageUrl },
    ],
    storyState: {
        braindump: [],
        synopsis: '',
        outline: [],
        characters: [],
        objects: [],
        scenes: [],
        narration: '',
        systemPrompts: DEFAULT_SYSTEM_PROMPTS,
        pendingSuggestions: null,
        selectedStartImageForVideo: null,
        videoUrl: null,
    }
});

const isSupported = 'showDirectoryPicker' in window && window.self === window.top;

function useDebouncedEffect(effect: () => void, deps: any[], delay: number) {
    const callback = useCallback(effect, deps);
    useEffect(() => {
        const handler = setTimeout(() => {
            callback();
        }, delay);
        return () => clearTimeout(handler);
    }, [callback, delay]);
}

export function useProjectPersistence(_options: Record<string, unknown>) {
    const [project, setProject] = useState<ProjectState>(getDefaultProjectState());
    const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
    
    const latestProjectRef = useRef(project);
    useEffect(() => {
        latestProjectRef.current = project;
    }, [project]);

    const dirHandleRef = useRef(dirHandle);
    useEffect(() => {
        dirHandleRef.current = dirHandle;
    }, [dirHandle]);

    const isSavingRef = useRef(false);
    const needsSaveRef = useRef(false);

    useEffect(() => {
        async function load() {
            try {
                let loadedProject: any = null; 
                if (isSupported) {
                    const handle = await getStoredDirectoryHandle();
                    if (handle) {
                        setDirHandle(handle);
                        loadedProject = await loadProjectFromDirectory(handle);
                    }
                } else {
                    loadedProject = await loadProjectFromIndexedDB();
                }
        
                if (loadedProject) {
                    const defaults = getDefaultProjectState();
                     // Sanitize loaded story state to remove deprecated fields
                    const { assistantState, seedImageUrl, ...restOfStoryState } = loadedProject.storyState || {};

                    // Migrate old string braindump to new array structure
                    if (typeof restOfStoryState.braindump === 'string' && restOfStoryState.braindump) {
                        restOfStoryState.braindump = [{
                            type: 'text',
                            id: `text_${Date.now()}`,
                            content: restOfStoryState.braindump,
                        }];
                    }


                    // Merge loaded project with defaults to ensure all fields are present
                    const mergedState: ProjectState = {
                        ...defaults,
                        ...loadedProject,
                        assets: { ...defaults.assets, ...(loadedProject.assets || {}) },
                        workbench: { ...defaults.workbench, ...(loadedProject.workbench || {}) },
                        pixshopState: { ...defaults.pixshopState, ...(loadedProject.pixshopState || {}) },
                        pastForwardState: { ...defaults.pastForwardState, ...(loadedProject.pastForwardState || {}) },
                        interactions: loadedProject.interactions || [],
                        voiceCreatorState: { ...defaults.voiceCreatorState, ...(loadedProject.voiceCreatorState || {}) },
                        storyState: { ...defaults.storyState, ...restOfStoryState },
                    };
                    
                    setProject(mergedState);
                }
            } catch (error) {
                console.error("Failed to load project state:", error);
            } finally {
                setIsLoaded(true);
            }
        }
        load();
    }, []);
    
    const doSave = useCallback(async (handleOverride?: FileSystemDirectoryHandle) => {
        if (!isLoaded) return;

        if (isSavingRef.current) {
            needsSaveRef.current = true;
            return;
        }

        isSavingRef.current = true;
        needsSaveRef.current = false;
        
        const projectToSave = latestProjectRef.current;
        setSaveStatus('saving');
        
        const effectiveHandle = handleOverride || dirHandleRef.current;

        try {
            if (isSupported && effectiveHandle) {
                await saveProjectToDirectory(effectiveHandle, projectToSave);
            } else {
                await saveProjectToIndexedDB(projectToSave);
            }
            setSaveStatus('saved');
            setTimeout(() => setSaveStatus('idle'), 2000);
        } catch (error) {
            console.error("Failed to save project:", error);
            setSaveStatus('error');
        } finally {
            isSavingRef.current = false;
            if (needsSaveRef.current) {
                setTimeout(() => doSave(), 100);
            }
        }
    }, [isLoaded, isSupported]);

    useDebouncedEffect(() => {
        if (isLoaded) {
            doSave();
        }
    }, [project, isLoaded, doSave], 1000);
    
    const manualSave = useCallback(async () => {
        if (isSavingRef.current) {
            needsSaveRef.current = true;
            return;
        }
        
        let effectiveDirHandle = dirHandle;

        if (isSupported && !effectiveDirHandle) {
            try {
                const handle = await selectAndStoreDirectoryHandle();
                if (handle) {
                    setDirHandle(handle);
                    effectiveDirHandle = handle;
                } else {
                    return;
                }
            } catch (error) {
                console.error("Directory selection for saving failed:", error);
                setSaveStatus('error');
                return;
            }
        }
        
        doSave(effectiveDirHandle);

    }, [dirHandle, isSupported, doSave]);

    const selectProjectFolder = useCallback(async () => {
        if (!isSupported) {
            alert("Your browser does not support local folder access. Project is saved in browser storage.");
            return;
        }
        try {
            const handle = await selectAndStoreDirectoryHandle();
            if (handle) {
                const loadedProject = await loadProjectFromDirectory(handle);
                if (!loadedProject) {
                    await saveProjectToDirectory(handle, latestProjectRef.current);
                }
                window.location.reload();
            }
        } catch (error) {
            console.error('Failed to change project folder:', error);
            alert(`An error occurred while changing the project folder. The app might not have the required permissions. Error: ${error instanceof Error ? error.message : String(error)}`);
        }
    }, [isSupported]);

    return {
        project,
        setProject,
        isLoaded,
        selectProjectFolder,
        folderName: dirHandle?.name || (isSupported ? null : 'Browser Storage'),
        isSupported,
        saveStatus,
        manualSave,
    };
}