
import React, { useState } from 'react';

const UploadIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
    </svg>
);


interface StartScreenProps {
    onFileSelect: (file: File) => void;
    initialImageUrl?: string | null;
    onUseInitialImage?: (imageUrl: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onFileSelect, initialImageUrl, onUseInitialImage }) => {
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const inputRef = React.useRef<HTMLInputElement>(null);

    const handleFile = (file: File | null | undefined) => {
        if (file && file.type.startsWith('image/')) {
            onFileSelect(file);
        } else {
            // TODO: Add user-facing error message
            console.error("Invalid file type. Please select an image.");
        }
    };

    const onDragEnter = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(true);
    };

    const onDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
    };

    const onDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
        const file = e.dataTransfer.files?.[0];
        handleFile(file);
    };

    const onButtonClick = () => {
        inputRef.current?.click();
    };
    
    const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        handleFile(file);
    };

    return (
        <main 
            className={`w-full h-full flex items-center justify-center p-4 sm:p-8 transition-colors duration-300 ${isDraggingOver ? 'bg-purple-500/10' : 'bg-gray-900/50'}`}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDragOver={onDragOver}
            onDrop={onDrop}
        >
             <div className="flex flex-col lg:flex-row items-stretch justify-center gap-8 max-w-4xl w-full">
                
                {/* Option 1: Use Last Generated Object */}
                {initialImageUrl && onUseInitialImage && (
                    <div className="flex-1 w-full flex flex-col items-center text-center p-6 border-2 border-dashed border-purple-400 rounded-xl bg-gray-900/50">
                        <h2 className="text-xl font-bold text-gray-200">Continue with Last Object</h2>
                        <p className="mt-1 mb-4 text-sm text-gray-400">Start a new project with the last object you generated or edited.</p>
                        <div className="w-full h-48 bg-black/20 rounded-lg flex items-center justify-center p-2 mb-4">
                            <img src={initialImageUrl} alt="Last generated object" className="max-w-full max-h-full object-contain rounded-md" />
                        </div>
                        <button
                            onClick={() => onUseInitialImage(initialImageUrl)}
                            className="w-full px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
                        >
                            Edit This Image
                        </button>
                    </div>
                )}

                {/* Divider */}
                {initialImageUrl && onUseInitialImage && (
                    <div className="hidden lg:flex flex-col items-center justify-center h-full">
                        <div className="w-px h-24 bg-gray-700"></div>
                        <span className="my-4 text-gray-500 font-semibold">OR</span>
                        <div className="w-px h-24 bg-gray-700"></div>
                    </div>
                )}
                
                {/* Option 2: Upload New Image */}
                <div className="flex-1 w-full text-center p-6 border-2 border-dashed border-gray-700 rounded-xl bg-gray-900/50 flex flex-col items-center justify-center">
                    <UploadIcon />
                    <h1 className="mt-4 text-xl font-bold text-gray-200">Start a New Project</h1>
                    <p className="mt-2 text-gray-400">Upload an image from your device to begin editing.</p>
                    <input
                        type="file"
                        ref={inputRef}
                        onChange={onFileChange}
                        accept="image/*"
                        className="hidden"
                    />
                    <button
                        onClick={onButtonClick}
                        className="mt-6 px-6 py-3 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
                    >
                        Upload an Image
                    </button>
                    <p className="mt-4 text-sm text-gray-500">or drag and drop it here</p>
                </div>

            </div>
        </main>
    );
};
