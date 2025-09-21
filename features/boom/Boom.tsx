import React, { useState, useCallback, useRef, FC, useEffect } from 'react';
import { ProjectState } from '../../hooks/useProjectPersistence';
import { StudioAsset, PromptCard } from '../../types';
import { Pixshop } from '../pixshop/Pixshop';
import { generateTextStream, generateImage, editImage, readFileAsDataURL } from '../../services/geminiService';
import { UploadIcon, XIcon, PenToolIcon } from '../../components/icons';
import { Sparkles, Pencil, Save, Trash2, PlusSquare } from 'lucide-react';
import { PromptCard as IdeaCard } from './PromptCard';

type GenerateMode = 'text' | 'image';
type TopSectionMode = 'generate' | 'edit';

// --- StudioInput (Generator) Component ---
const StudioInput: FC<{
    onGenerate: (prompt: string, mode: GenerateMode, image?: File) => void;
    isLoading: boolean;
    prompt: string;
    onPromptChange: (value: string) => void;
    imageFile: File | null;
    onImageFileChange: (file: File | null) => void;
    imagePreview: string | null;
    onImagePreviewChange: (url: string | null) => void;
}> = ({ onGenerate, isLoading, prompt, onPromptChange, imageFile, onImageFileChange, imagePreview, onImagePreviewChange }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [mode, setMode] = useState<GenerateMode>('image');

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            onImageFileChange(file);
            try {
                const dataUrl = await readFileAsDataURL(file);
                onImagePreviewChange(dataUrl);
            } catch (error) {
                console.error(error);
                onImagePreviewChange(null);
            }
        }
    };

    const handleClearImage = (e: React.MouseEvent) => {
        e.stopPropagation();
        onImageFileChange(null);
        onImagePreviewChange(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };
    
    const handlePreviewClick = () => {
        if (!imagePreview && !isLoading) {
            fileInputRef.current?.click();
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (prompt.trim() || imageFile) {
            onGenerate(prompt.trim(), mode, imageFile || undefined);
        }
    };

    return (
        <div className="flex flex-col gap-3 h-full">
            <div className="flex-shrink-0 flex items-center justify-between">
                 <h2 className="text-xl text-purple-400">Control Deck</h2>
                 <div className="bg-gray-800/50 p-1 rounded-lg border border-gray-700 self-center">
                    {(['text', 'image'] as GenerateMode[]).map(m => (
                        <button
                            key={m}
                            onClick={() => setMode(m)}
                            disabled={isLoading}
                            className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${mode === m ? 'bg-purple-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}
                        >
                           {m === 'text' ? 'Text' : 'Image'}
                        </button>
                    ))}
                </div>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 flex-grow">
                <div className="flex-grow flex flex-col p-3 bg-gray-800/50 border border-gray-700 rounded-lg">
                    <textarea
                        value={prompt}
                        onChange={(e) => onPromptChange(e.target.value)}
                        placeholder={mode === 'text' ? "Brainstorm ideas, write outlines..." : "Describe the image to create or edit..."}
                        disabled={isLoading}
                        className="w-full flex-grow bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none resize-none"
                    />
                    {mode === 'image' && (
                        <div 
                            className={`relative group w-16 h-16 mt-2 flex-shrink-0 bg-gray-900/50 rounded flex items-center justify-center border border-dashed border-gray-600 transition-colors
                                ${!imagePreview && 'hover:border-purple-500 cursor-pointer'}
                            `}
                            onClick={handlePreviewClick}
                            title={imagePreview ? "Image preview" : "Click to upload an image"}
                        >
                            {imagePreview ? (
                                <>
                                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover rounded" />
                                    <button type="button" onClick={handleClearImage} className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <XIcon className="w-3 h-3" />
                                    </button>
                                </>
                            ) : (
                                <UploadIcon />
                            )}
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                        </div>
                    )}
                </div>
                <div className="flex items-center justify-end">
                    <button type="submit" disabled={isLoading || (!prompt.trim() && !imageFile)} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 disabled:bg-gray-600 transition-colors">
                        {isLoading ? <div className="w-5 h-5 border-2 border-t-white border-transparent rounded-full animate-spin"></div> : <Sparkles size={18} />}
                        Generate
                    </button>
                </div>
            </form>
        </div>
    );
};

// --- CardEditor Component ---
const CardEditor: FC<{
    card: PromptCard;
    onSave: (card: PromptCard) => void;
    onCancel: () => void;
}> = ({ card, onSave, onCancel }) => {
    const [editedCard, setEditedCard] = useState(card);

    const handleSave = () => {
        onSave(editedCard);
    };

    return (
        <div className="flex flex-col gap-3 h-full">
            <div className="flex-shrink-0 flex items-center justify-between">
                <h2 className="text-xl text-yellow-400">Card Editor</h2>
            </div>
            <div className="flex-grow grid grid-cols-2 gap-3 overflow-y-auto">
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Title</label>
                    <input type="text" value={editedCard.title} onChange={e => setEditedCard(c => ({...c, title: e.target.value}))} className="bg-gray-800 p-2 rounded-md border border-gray-700 focus:ring-yellow-500 focus:border-yellow-500"/>
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Image URL</label>
                    <input type="text" value={editedCard.imageUrl} onChange={e => setEditedCard(c => ({...c, imageUrl: e.target.value}))} className="bg-gray-800 p-2 rounded-md border border-gray-700 focus:ring-yellow-500 focus:border-yellow-500"/>
                </div>
                <div className="flex flex-col gap-1 col-span-2">
                    <label className="text-xs text-gray-400">Description</label>
                    <textarea value={editedCard.description} onChange={e => setEditedCard(c => ({...c, description: e.target.value}))} rows={2} className="bg-gray-800 p-2 rounded-md border border-gray-700 resize-none focus:ring-yellow-500 focus:border-yellow-500"/>
                </div>
                <div className="flex flex-col gap-1 col-span-2">
                    <label className="text-xs text-gray-400">Prompt</label>
                    <textarea value={editedCard.prompt} onChange={e => setEditedCard(c => ({...c, prompt: e.target.value}))} rows={4} className="bg-gray-800 p-2 rounded-md border border-gray-700 resize-y focus:ring-yellow-500 focus:border-yellow-500"/>
                </div>
            </div>
            <div className="flex-shrink-0 flex items-center justify-end gap-2">
                <button onClick={onCancel} className="px-4 py-2 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-600">Cancel</button>
                <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black font-semibold rounded-lg hover:bg-yellow-400">
                    <Save size={18} /> Save Changes
                </button>
            </div>
        </div>
    );
};

// --- Main Studio (Boom) Component ---
export const Boom: React.FC<{
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}> = ({ project, onStateChange }) => {
    const [prompt, setPrompt] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [editingAsset, setEditingAsset] = useState<StudioAsset | null>(null);
    const [topSectionMode, setTopSectionMode] = useState<TopSectionMode>('generate');
    const [cardToEdit, setCardToEdit] = useState<PromptCard | null>(null);

    const setStudioAssets = (updater: (draft: StudioAsset[]) => StudioAsset[]) => {
        onStateChange(draft => { draft.studioAssets = updater(draft.studioAssets); });
    };

    const handleGenerate = useCallback(async (genPrompt: string, mode: GenerateMode, file?: File) => {
        setIsLoading(true);
        setError(null);
        try {
            const newAssetId = `asset_${Date.now()}`;
            if (mode === 'text') {
                const stream = generateTextStream(genPrompt, 'gemini-2.5-flash');
                let fullText = '';
                for await (const chunk of stream) fullText += chunk.text;
                setStudioAssets(current => [{ id: newAssetId, type: 'text', prompt: genPrompt, content: fullText, timestamp: Date.now() }, ...current]);
            } else {
                let resultImageUrl: string | null = null;
                if (file) {
                    const dataUrl = await readFileAsDataURL(file);
                    const base64 = dataUrl.split(',')[1];
                    const mime = dataUrl.match(/data:(.+);base64/)?.[1] || 'image/png';
                    resultImageUrl = (await editImage(genPrompt, base64, mime)).editedImage;
                } else {
                    resultImageUrl = await generateImage(genPrompt);
                }
                if (resultImageUrl) {
                    setStudioAssets(current => [{ id: newAssetId, type: 'image', prompt: genPrompt, content: resultImageUrl, timestamp: Date.now() }, ...current]);
                } else {
                    throw new Error("Model did not return a valid image.");
                }
            }
            setPrompt('');
            setImageFile(null);
            setImagePreview(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setTimeout(() => setError(null), 5000);
        } finally {
            setIsLoading(false);
        }
    }, [onStateChange]);
    
    const handleUseCard = (card: PromptCard) => {
        setPrompt(card.prompt);
        // This is a simple implementation. A more advanced one might handle the image URL.
    };

    const handleEditCard = (card: PromptCard) => {
        setCardToEdit(card);
        setTopSectionMode('edit');
    };

    const handleAddCard = () => {
        setCardToEdit({
            id: `card_${Date.now()}`,
            title: 'New Card',
            description: '',
            prompt: '',
            imageUrl: 'https://images.unsplash.com/photo-1533450718592-29d45635f0a9?q=80&w=800&auto=format&fit=crop'
        });
        setTopSectionMode('edit');
    };
    
    const handleDeleteCard = (id: string) => {
        onStateChange(draft => {
            draft.promptCards = draft.promptCards.filter(c => c.id !== id);
        });
    };

    const handleSaveCard = (cardToSave: PromptCard) => {
        onStateChange(draft => {
            const cardIndex = draft.promptCards.findIndex(c => c.id === cardToSave.id);
            if (cardIndex > -1) {
                draft.promptCards[cardIndex] = cardToSave;
            } else {
                draft.promptCards.push(cardToSave);
            }
        });
        setTopSectionMode('generate');
        setCardToEdit(null);
    };

    const handleCancelEdit = () => {
        setTopSectionMode('generate');
        setCardToEdit(null);
    };

    if (editingAsset) {
        // Pixshop integration remains as before, but is not the main focus of this change.
        return <Pixshop initialImageUrl={editingAsset.content} pixshopState={project.pixshopState} onStateChange={(newState) => onStateChange(draft => { draft.pixshopState = newState; })} onExit={() => setEditingAsset(null)} />;
    }
    
    return (
        <div className="flex flex-col h-full p-4 border border-gray-800 rounded-lg bg-gray-900/50">
            <div className="flex-shrink-0 h-1/3 p-4 border-b border-gray-700 bg-gray-900 rounded-t-lg -m-4 mb-0">
                {topSectionMode === 'generate' ? (
                    <StudioInput
                        onGenerate={handleGenerate}
                        isLoading={isLoading}
                        prompt={prompt}
                        onPromptChange={setPrompt}
                        imageFile={imageFile}
                        onImageFileChange={setImageFile}
                        imagePreview={imagePreview}
                        onImagePreviewChange={setImagePreview}
                    />
                ) : cardToEdit ? (
                    <CardEditor card={cardToEdit} onSave={handleSaveCard} onCancel={handleCancelEdit} />
                ) : null}
            </div>
            
            <div className="flex-grow pt-4 overflow-y-auto">
                 <h2 className="text-xl text-purple-400 mb-4">Idea Grid</h2>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {project.promptCards.map(card => (
                        <IdeaCard 
                            key={card.id}
                            card={card}
                            onUse={handleUseCard}
                            onEdit={handleEditCard}
                            onDelete={handleDeleteCard}
                        />
                    ))}
                    <button onClick={handleAddCard} className="flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-700 rounded-lg text-gray-500 hover:text-purple-400 hover:border-purple-500 transition-colors">
                        <PlusSquare size={32} />
                        <span className="font-semibold">Add New Card</span>
                    </button>
                 </div>
            </div>

             {error && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-red-500/90 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-lg">
                   {error}
                </div>
            )}
        </div>
    );
};
