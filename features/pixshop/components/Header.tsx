import React from 'react';
import { PenToolIcon, UseAsOriginalIcon } from '../../../components/icons';

// A generic icon wrapper for SVG paths
const Icon: React.FC<{ path: string; className?: string }> = ({ path, className = "w-5 h-5" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={className}>
        <path fillRule="evenodd" d={path} clipRule="evenodd" />
    </svg>
);

const Spinner: React.FC = () => (
    <div className="w-5 h-5 border-2 border-t-purple-400 border-gray-600 rounded-full animate-spin"></div>
);

const HeaderButton: React.FC<{
    onClick?: () => void;
    onMouseDown?: () => void;
    onMouseUp?: () => void;
    disabled?: boolean;
    children: React.ReactNode;
    label: string;
}> = ({ onClick, onMouseDown, onMouseUp, disabled, children, label }) => (
    <button
        onClick={onClick}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp} // Stop comparing if mouse leaves button
        disabled={disabled}
        aria-label={label}
        className="flex items-center gap-2 px-3 py-2 bg-gray-700/50 text-gray-300 rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
    >
        {children}
    </button>
);


interface HeaderProps {
    onUndo: () => void;
    canUndo: boolean;
    onRedo: () => void;
    canRedo: boolean;
    onReset: () => void;
    onDownload: () => void;
    isProcessing: boolean;
    onCompareToggle: (isComparing: boolean) => void;
    onCancel: () => void;
    onCoDraw: () => void;
    onExit?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
    onUndo,
    canUndo,
    onRedo,
    canRedo,
    onReset,
    onDownload,
    isProcessing,
    onCompareToggle,
    onCancel,
    onCoDraw,
    onExit,
}) => {
    return (
        <header className="flex-shrink-0 p-2 flex justify-between items-center bg-gray-900/50 border-b border-gray-700">
            <div className="flex items-center gap-2">
                {onExit && (
                    <HeaderButton onClick={onExit} disabled={isProcessing} label="Back to main view">
                        <UseAsOriginalIcon />
                        <span className="hidden sm:inline text-sm">Back</span>
                    </HeaderButton>
                )}
                <HeaderButton onClick={onUndo} disabled={!canUndo} label="Undo last action">
                    <Icon path="M10 2a8 8 0 00-6.32 12.905l-1.425 1.425A.5.5 0 002.5 17h5a.5.5 0 00.5-.5v-5a.5.5 0 00-.854-.354L6.293 12.5A6 6 0 1110 4z" />
                    <span className="hidden sm:inline text-sm">Undo</span>
                </HeaderButton>
                <HeaderButton onClick={onRedo} disabled={!canRedo} label="Redo last action">
                    <Icon path="M10 4a6 6 0 10-1.293 8.5L7.854 11.646a.5.5 0 00-.854.354v5a.5.5 0 00.5.5h5a.5.5 0 00.354-.854l-1.425-1.425A8 8 0 0010 2z" />
                     <span className="hidden sm:inline text-sm">Redo</span>
                </HeaderButton>
                 <HeaderButton onClick={onReset} disabled={isProcessing || !canUndo} label="Reset all changes">
                    <Icon path="M10 2a.5.5 0 01.5.5v1.51a6.996 6.996 0 015.31 9.38L18.5 16.5a.5.5 0 01-.354.854h-4.5a.5.5 0 01-.5-.5v-4.5a.5.5 0 01.854-.354l1.267 1.268A5 5 0 1010 5.51V7a.5.5 0 01-1 0V2.5a.5.5 0 01.5-.5z" />
                     <span className="hidden sm:inline text-sm">Reset</span>
                </HeaderButton>
            </div>

            {isProcessing && (
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-purple-400">
                        <Spinner />
                        <span className="text-sm font-semibold animate-pulse">Processing...</span>
                    </div>
                    <button
                        onClick={onCancel}
                        className="px-3 py-2 bg-red-600/80 text-white text-sm font-semibold rounded-md hover:bg-red-700/80 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            )}

            <div className="flex items-center gap-2">
                <HeaderButton onClick={onCoDraw} disabled={isProcessing} label="Co-Draw on Image">
                    <PenToolIcon />
                    <span className="hidden sm:inline text-sm">Co-Draw</span>
                </HeaderButton>
                 <HeaderButton 
                    onMouseDown={() => onCompareToggle(true)}
                    onMouseUp={() => onCompareToggle(false)}
                    disabled={isProcessing || !canUndo} 
                    label="Hold to compare with original"
                >
                    <Icon path="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                    <Icon path="M.2 10a11 11 0 0119.6 0A11 11 0 01.2 10zm9.8 4a4 4 0 100-8 4 4 0 000 8z" />
                     <span className="hidden sm:inline text-sm">Compare</span>
                </HeaderButton>
                <button
                    onClick={onDownload}
                    disabled={isProcessing}
                    className="flex items-center gap-2 px-3 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-purple-800/50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
                >
                    <Icon path="M5 4a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2H5zm0 2h10v6H5V6z" />
                    <Icon path="M10 18a.5.5 0 001 0v-5.586l1.293 1.293a.5.5 0 00.707-.707l-2-2a.5.5 0 00-.707 0l-2 2a.5.5 0 10.707.707L9 12.414V18z" />
                    <span className="hidden sm:inline text-sm">Download</span>
                </button>
            </div>
        </header>
    );
};