import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { UploadIcon, SendIcon, XIcon } from './icons';
import { SystemPromptModal } from './CollapsibleInput';

interface ImageEditorInputProps {
  onSubmit: (prompt: string) => void;
  disabled: boolean;
  prompt: string;
  onPromptChange: (value: string) => void;
  imagePreviewUrl: string | null;
  onImageFileChange: (file: File) => void;
  onClearImage: () => void;
  title: string;
  subtitle: string;
  systemPrompt: string;
  onSystemPromptChange: (value: string) => void;
}

export const ImageEditorInput: React.FC<ImageEditorInputProps> = ({ 
    onSubmit, 
    disabled, 
    prompt, 
    onPromptChange, 
    imagePreviewUrl,
    onImageFileChange,
    onClearImage,
    title,
    subtitle,
    systemPrompt,
    onSystemPromptChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSystemPromptModalOpen, setIsSystemPromptModalOpen] = useState(false);
  const modalRoot = document.getElementById('modal-root');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type.startsWith('image/')) {
        onImageFileChange(selectedFile);
    }
     // Reset the file input so the same file can be selected again
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt || imagePreviewUrl) {
      onSubmit(trimmedPrompt);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div 
        className="flex items-baseline gap-3 cursor-pointer"
        onDoubleClick={() => setIsSystemPromptModalOpen(true)}
        title="Double-click to edit System Prompt (for image editing)"
      >
          <h2 className="text-xl text-purple-400">{title}</h2>
          <p className="text-xs text-gray-400">{subtitle}</p>
      </div>
      
      {isSystemPromptModalOpen && modalRoot && createPortal(
        <SystemPromptModal 
            value={systemPrompt}
            onChange={onSystemPromptChange}
            placeholder="e.g., You are an expert photo editor AI..."
            focusRingColor="focus:ring-purple-500"
            onClose={() => setIsSystemPromptModalOpen(false)}
        />,
        modalRoot
      )}

      <form onSubmit={handleSubmit} className="flex items-center w-full gap-3 bg-gray-800 border border-gray-700 rounded-md focus-within:ring-2 focus-within:ring-purple-500 transition-shadow duration-200 p-2">
        <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
            disabled={disabled}
        />
        <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="flex-shrink-0 p-2 text-gray-400 hover:text-purple-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
            aria-label="Upload an image"
        >
            <UploadIcon />
        </button>

        {imagePreviewUrl && (
            <div className="relative group flex-shrink-0">
                <img src={imagePreviewUrl} alt="Preview" className="h-8 w-8 object-cover rounded" />
                <button
                    type="button"
                    onClick={onClearImage}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remove image"
                >
                    <XIcon className="w-3 h-3"/>
                </button>
            </div>
        )}

        <span className="text-purple-400 pl-2 pr-1 select-none">&gt;</span>
        <input
            type="text"
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            placeholder="Enter a prompt to generate or edit..."
            disabled={disabled}
            className="flex-grow bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none"
            autoComplete="off"
        />
        <button
            type="submit"
            disabled={disabled || (!prompt.trim() && !imagePreviewUrl)}
            className="p-2 text-gray-400 hover:text-purple-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
            aria-label="Send to Image Editor"
        >
            <SendIcon />
        </button>
      </form>
    </div>
  );
};