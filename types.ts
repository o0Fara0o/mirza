export interface Task {
  id: string;
  title: string;
  dueDate: string | null; // ISO string for date
  isCompleted: boolean;
}

// --- NEW ASSET-CENTRIC TYPES ---

export interface BaseAsset {
    id: string;
    name: string;
    description: string;
    timestamp: number;
}

export interface CharacterAsset extends BaseAsset {
    type: 'character';
    visualPrompt: string;
    imageUrl: string | null;
    isGeneratingImage: boolean;
    generationError: string | null;
}

export interface SceneAsset extends BaseAsset {
    type: 'scene';
    visualPrompt: string;
    imageUrl: string | null;
    isGeneratingImage: boolean;
    generationError: string | null;
}

export interface ImageAsset extends BaseAsset {
    type: 'image';
    prompt: string;
    content: string; // data URL
}

export interface ScriptAsset extends BaseAsset {
    type: 'script';
    content: string; // text content
    isPlayingAudio?: boolean;
}

export type Asset = CharacterAsset | SceneAsset | ImageAsset | ScriptAsset;

// --- WORKBENCH TYPES ---

export interface WorkbenchNode {
    id: string;
    assetId: string;
    assetType: Asset['type'];
    position: { x: number; y: number };
    size?: { width: number; height: number };
}

export interface WorkbenchEdge {
    id:string;
    sourceNodeId: string;
    targetNodeId: string;
}

// --- MIRZA ASSISTANT ---
export interface Suggestion {
    title: string;
    content: string;
}


// --- PIXSHOP & CONSOLE TYPES (Unchanged for now) ---
export interface PixshopState {
    history: string[];
    historyIndex: number;
}

export enum InteractionType {
  TEXT = 'text',
  IMAGE = 'image',
}

export interface TextStreamPayload {
  streamedContent: string;
}

export interface ImageStreamPayload {
  imageUrl: string | null;
  textResponse: string | null;
}

export type InteractionPayload = TextStreamPayload | ImageStreamPayload;

export interface Interaction {
  id: string;
  type: InteractionType;
  prompt: string;
  model: string;
  payload: InteractionPayload;
  isLoading: boolean;
  error: string | null;
}

// --- PAST FORWARD TYPES (Unchanged) ---
export interface AlbumCard {
    id: string;
    title: string;
    prompt: string;
    status: 'pending' | 'done' | 'error';
    url?: string;
    error?: string;
    position: { x: number; y: number };
    rotation: number;
    isFlipped: boolean;
}

export interface Album {
    id: string;
    title: string;
    themePrompt: string;
    cards: AlbumCard[];
    position: { x: number; y: number };
    isOpen: boolean;
    color: string;
}

// --- VOICE CREATOR TYPES (Unchanged) ---
export type CharacterType = 'dog' | 'cat' | 'hamster' | 'fox' | 'bear' | 'panda' | 'lion' | 'sloth' | 'skunk' | 'owl' | 'peacock' | 'parrot' | 'frog' | 'trex' | '';
export type RoleType = 'Pirate' | 'Cowboy' | 'Surfer' | 'Royalty' | 'Robot' | 'Clown' | 'Nerd' | '';
export type MoodType = 'Happy' | 'Sad' | 'Angry' | 'Terrified' | 'Tired' | 'Amazed' | 'Relieved' | '';
export type StyleType = 'Speaking' | 'Reading' | 'Yelling' | 'Performing' | 'Dramatic' | 'Whispering' | 'Poetry' | '';

export interface VoiceCreatorState {
    // Selections
    selectedTtsModel: 'flash' | 'pro';
    selectedCharacter: CharacterType;
    selectedRole: RoleType;
    selectedMood: MoodType;
    selectedStyle: StyleType;
    
    // Generation state
    characterImageUrl: string;
    isGeneratingImage: boolean;
    imageGenerationError: string | null;

    // Conversation state
    isConnecting: boolean;
    isPlaying: boolean;
    isListening: boolean;
}

// --- STORY CREATOR V2 TYPES ---

export interface TextBraindumpItem {
    type: 'text';
    id: string;
    content: string;
}

export interface SeparationSuggestion {
    id: string;
    name: string;
    description: string;
    type: 'character' | 'object';
}

export interface SeparationPlan {
    suggestions: SeparationSuggestion[];
    isPending: boolean;
    error: string | null;
}

export interface ImageBraindumpItem {
    type: 'image';
    id: string;
    filename: string;
    dataUrl: string;
    mimeType: string;
    description: string;
    isGeneratingDescription: boolean;
    separationPlan: SeparationPlan | null;
}

export interface AudioBraindumpItem {
    type: 'audio';
    id: string;
    filename: string;
    dataUrl: string;
}

export interface TextFileBraindumpItem {
    type: 'text_file';
    id: string;
    filename: string;
    content: string;
    summary: string;
    isGeneratingSummary: boolean;
}

export type BraindumpItem = TextBraindumpItem | ImageBraindumpItem | AudioBraindumpItem | TextFileBraindumpItem;

export interface StoryCharacter {
    id: string;
    name: string;
    description: string;
    visualPrompt: string;
    imageUrl: string | null;
    isGeneratingImage: boolean;
    generationError: string | null;
}

export interface StoryObject {
    id: string;
    name: string;
    description: string;
    visualPrompt: string;
    imageUrl: string | null;
    isGeneratingImage: boolean;
    generationError: string | null;
}

export interface StoryScene {
    id: string;
    description: string;
    visualPrompt: string;
    imageUrl: string | null;
    isGeneratingImage: boolean;
    generationError: string | null;
}

export interface OutlineItem {
    id: string;
    title: string;
    summary: string;
}

export interface StorySystemPrompts {
    synopsis: string;
    outline: string;
    characters: string;
    scenes: string;
    narration: string;
}

export interface PendingSuggestions {
    type: 'synopsis' | 'outline' | 'characters' | 'scenes' | 'narration';
    suggestions: any[];
}

export interface StoryState {
    braindump: BraindumpItem[];
    synopsis: string;
    outline: OutlineItem[];
    characters: StoryCharacter[];
    objects: StoryObject[];
    scenes: StoryScene[];
    narration: string;
    systemPrompts: StorySystemPrompts;
    pendingSuggestions: PendingSuggestions | null;
    selectedStartImageForVideo: string | null;
    videoUrl: string | null;
}

// For Boom
export interface StudioAsset {
  id: string;
  type: 'text' | 'image';
  prompt: string;
  content: string; // text content or data URL for image
  timestamp: number;
}

export interface PromptCard {
  id: string;
  title: string;
  description: string;
  prompt: string;
  imageUrl: string;
}

// For CharactersStep/ScenesStep
export interface GeneratedCharacter {
    name: string;
    description: string;
    visualPrompt: string;
}

export interface GeneratedScene {
    description: string;
    visualPrompt: string;
}