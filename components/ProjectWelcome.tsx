import React from 'react';
import { FolderIcon } from './icons';

interface ProjectWelcomeProps {
    onSelectFolder: () => void;
    isSupported: boolean;
}

export const ProjectWelcome: React.FC<ProjectWelcomeProps> = ({ onSelectFolder, isSupported }) => {
    return (
        <div className="h-screen w-screen bg-black flex items-center justify-center p-8">
            <div className="text-center max-w-2xl">
                <div className="inline-block p-4 bg-gray-800 border-2 border-dashed border-gray-700 rounded-full">
                     <FolderIcon />
                </div>
                <h1 className="mt-6 text-3xl font-bold text-gray-200">Welcome to the Gemini Creative Console</h1>
                
                {isSupported ? (
                    <>
                        <p className="mt-4 text-lg text-gray-400">
                            To get started, please select a local folder for your project. All your work, including images and text, will be automatically saved there.
                        </p>
                        <button
                            onClick={onSelectFolder}
                            className="mt-8 px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors duration-200 text-lg flex items-center gap-3 mx-auto"
                        >
                            <FolderIcon />
                            Select Project Folder
                        </button>
                        <p className="mt-4 text-xs text-gray-600">
                            This allows you to keep your project files directly on your computer.
                        </p>
                    </>
                ) : (
                    <>
                        <p className="mt-4 text-lg text-gray-400">
                           Your browser doesn't support direct folder access. Your project will be saved to this browser's local storage.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-8 px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors duration-200 text-lg"
                        >
                            Continue
                        </button>
                         <p className="mt-4 text-xs text-gray-600">
                            For the best experience with local file saving, please use a browser like Google Chrome or Microsoft Edge.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
};