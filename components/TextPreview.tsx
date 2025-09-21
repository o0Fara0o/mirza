import React from 'react';

interface TextPreviewProps {
    text: string | null;
}

export const TextPreview: React.FC<TextPreviewProps> = ({ text }) => {
    return (
        <div>
            <h3 className="text-xs text-gray-400 mb-2">Last Text Response</h3>
            <div className="w-full aspect-video bg-gray-800 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-700 p-2 overflow-hidden">
                {text ? (
                    <p className="text-gray-300 text-xs w-full h-full overflow-y-auto whitespace-pre-wrap">{text}</p>
                ) : (
                    <p className="text-gray-500 text-xs text-center px-2">The most recent text response will appear here.</p>
                )}
            </div>
        </div>
    );
};