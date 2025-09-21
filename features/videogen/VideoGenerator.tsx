import React, { useState, useRef } from 'react';
import { generateVideo, readFileAsDataURL } from '../../services/geminiService';
import { VideoControls } from './VideoControls';
import { VideoPreview } from './VideoPreview';

interface VideoGeneratorProps {
    prompt: string;
    onPromptChange: (prompt: string) => void;
    imageDataUrl: string | null;
    onImageDataUrlChange: (url: string | null) => void;
}

export const VideoGenerator: React.FC<VideoGeneratorProps> = ({
    prompt,
    onPromptChange,
    imageDataUrl,
    onImageDataUrlChange
}) => {
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    
    const abortControllerRef = useRef<AbortController | null>(null);

    const handleImageFileChange = async (file: File | null) => {
        if (file) {
            try {
                const dataUrl = await readFileAsDataURL(file);
                onImageDataUrlChange(dataUrl);
            } catch (err) {
                setError("Failed to read the selected image file.");
                onImageDataUrlChange(null);
            }
        } else {
            onImageDataUrlChange(null);
        }
    };

    const handleGenerate = async () => {
        if (!prompt.trim()) {
            setError("Prompt cannot be empty.");
            return;
        }

        abortControllerRef.current = new AbortController();
        const { signal } = abortControllerRef.current;
        
        setIsLoading(true);
        setError(null);
        setGeneratedVideoUrl(null);
        setLoadingMessage('Preparing request...');

        try {
            let imagePayload: { base64: string; mimeType: string } | null = null;
            if (imageDataUrl) {
                setLoadingMessage('Processing image...');
                const base64 = imageDataUrl.split(',')[1];
                const mimeMatch = imageDataUrl.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/);
                if (!mimeMatch) throw new Error("Could not determine image MIME type.");
                imagePayload = { base64, mimeType: mimeMatch[1] };
            }

            const videoBlobUrl = await generateVideo(
                prompt,
                imagePayload,
                (message) => setLoadingMessage(message),
                signal
            );
            
            setGeneratedVideoUrl(videoBlobUrl);

        } catch (err) {
            const isAbort = err instanceof Error && err.name === 'AbortError';
            if (!isAbort) {
                 setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            }
        } finally {
            setIsLoading(false);
            setLoadingMessage('');
            abortControllerRef.current = null;
        }
    };
    
    const handleCancel = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            setIsLoading(false);
            setError("Operation cancelled by user.");
        }
    };

    return (
        <main className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full p-4 border border-gray-800 rounded-lg bg-gray-900/50">
           <VideoControls 
                prompt={prompt}
                onPromptChange={onPromptChange}
                previewUrl={imageDataUrl}
                onImageFileChange={handleImageFileChange}
                onGenerate={handleGenerate}
                onCancel={handleCancel}
                isLoading={isLoading}
           />
           <VideoPreview
                videoUrl={generatedVideoUrl}
                isLoading={isLoading}
                loadingMessage={loadingMessage}
                error={error}
           />
        </main>
    );
};