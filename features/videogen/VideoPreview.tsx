import React from 'react';

interface VideoPreviewProps {
    videoUrl: string | null;
    isLoading: boolean;
    loadingMessage: string;
    error: string | null;
}

const LoadingIndicator: React.FC<{ message: string }> = ({ message }) => (
    <div className="flex flex-col items-center justify-center text-center gap-4">
      <div className="w-10 h-10 border-4 border-t-green-400 border-gray-600 rounded-full animate-spin"></div>
      <div>
        <p className="text-lg text-gray-300 font-semibold">Generating Video...</p>
        <p className="text-sm text-gray-400 mt-1 max-w-xs">{message}</p>
      </div>
    </div>
);

export const VideoPreview: React.FC<VideoPreviewProps> = ({ videoUrl, isLoading, loadingMessage, error }) => {
    return (
        <div className="flex items-center justify-center p-4 bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-700 min-h-[300px]">
            {isLoading ? (
                <LoadingIndicator message={loadingMessage} />
            ) : error ? (
                <div className="text-center p-4">
                    <h3 className="text-lg text-red-400 font-semibold">Error</h3>
                    <p className="text-gray-300 mt-2 max-w-md">{error}</p>
                </div>
            ) : videoUrl ? (
                <video
                    src={videoUrl}
                    controls
                    autoPlay
                    loop
                    className="max-w-full max-h-full rounded-md"
                    style={{ maxHeight: '75vh' }}
                >
                    Your browser does not support the video tag.
                </video>
            ) : (
                <div className="text-center text-gray-500">
                    <h3 className="text-2xl font-bold">Video Output</h3>
                    <p className="mt-2">Your generated video will appear here.</p>
                </div>
            )}
        </div>
    );
};