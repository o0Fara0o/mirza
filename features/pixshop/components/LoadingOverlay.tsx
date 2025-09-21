import React from 'react';

const Spinner: React.FC = () => (
    <div className="w-12 h-12 border-4 border-t-purple-500 border-gray-600 rounded-full animate-spin"></div>
);

interface LoadingOverlayProps {
    onCancel: () => void;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ onCancel }) => {
    return (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
            <Spinner />
            <p className="mt-4 text-lg text-gray-300 font-semibold">AI is working its magic...</p>
            <p className="text-sm text-gray-400">This may take a moment.</p>
            <button
                onClick={onCancel}
                className="mt-6 px-4 py-2 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700 transition-colors"
                aria-label="Cancel image generation"
            >
                Cancel
            </button>
        </div>
    );
};
