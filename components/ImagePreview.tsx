import React from 'react';

interface ImagePreviewProps {
    imageUrl: string | null;
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({ imageUrl }) => {
    return (
        <div>
            <h3 className="text-xs text-gray-400 mb-2">Last Generated Image</h3>
            <div className="w-full aspect-video bg-gray-800 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-700 p-2">
                {imageUrl ? (
                    <img src={imageUrl} alt="Last generated image" className="rounded-md max-w-full max-h-full object-contain" />
                ) : (
                    <p className="text-gray-500 text-xs text-center px-2">The most recent image you generate will appear here.</p>
                )}
            </div>
        </div>
    );
};