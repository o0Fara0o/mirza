import React, { useRef, useState, useEffect } from 'react';
import { UploadIcon } from '../../components/icons';

interface VideoControlsProps {
    prompt: string;
    onPromptChange: (value: string) => void;
    previewUrl: string | null;
    onImageFileChange: (file: File | null) => void;
    onGenerate: () => void;
    onCancel: () => void;
    isLoading: boolean;
}

export const VideoControls: React.FC<VideoControlsProps> = ({
    prompt,
    onPromptChange,
    previewUrl,
    onImageFileChange,
    onGenerate,
    onCancel,
    isLoading
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [imageFileName, setImageFileName] = useState<string | null>(null);

    useEffect(() => {
        // If the preview URL is cleared externally, also clear the file name
        if (!previewUrl) {
            setImageFileName(null);
        }
    }, [previewUrl]);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setImageFileName(file?.name || null);
        onImageFileChange(file);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (!isLoading && prompt.trim()) {
            onGenerate();
          }
        }
      };

    return (
        <div className="flex flex-col gap-4 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div>
                <h2 className="text-xl text-green-400">veo-2.0-generate-001</h2>
                <p className="text-xs text-gray-400">Video Generation</p>
            </div>
            
            <p className="text-sm text-gray-400">
                Describe the video you want to create. You can also provide an optional starting image. 
                Video generation can take several minutes to complete.
            </p>

            <div className="flex flex-col gap-2 flex-grow">
                 <label htmlFor="video-prompt" className="text-sm font-semibold text-gray-300">Prompt</label>
                 <textarea
                    id="video-prompt"
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="e.g., A neon hologram of a cat driving at top speed..."
                    disabled={isLoading}
                    className="flex-grow w-full bg-gray-900/80 p-3 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 rounded-md resize-y border border-gray-700"
                    rows={6}
                />
            </div>

            <div className="flex flex-col gap-2">
                 <label className="text-sm font-semibold text-gray-300">Start Image (Optional)</label>
                 <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                    disabled={isLoading}
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="flex items-center gap-3 w-full px-3 py-2 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed transition-colors"
                >
                    <UploadIcon />
                    {previewUrl && <img src={previewUrl} alt="Preview" className="h-8 w-8 object-cover rounded" />}
                    <span className="truncate">{imageFileName || 'Upload an image...'}</span>
                    {previewUrl && <button
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            onImageFileChange(null);
                            if (fileInputRef.current) fileInputRef.current.value = ''; 
                        }}
                        className="ml-auto text-red-400 hover:text-red-600 text-lg flex-shrink-0"
                        title="Remove image"
                    >&times;</button>}
                </button>
            </div>
            
            <button
                onClick={isLoading ? onCancel : onGenerate}
                disabled={!isLoading && !prompt.trim()}
                className={`w-full mt-auto px-4 py-3 text-white font-semibold rounded-md transition-colors ${
                    isLoading 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-green-600 hover:bg-green-700 disabled:bg-green-800/50 disabled:cursor-not-allowed'
                }`}
            >
                {isLoading ? 'Cancel' : 'Generate Video'}
            </button>
        </div>
    );
};