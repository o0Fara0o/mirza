import { useCallback } from 'react';
import { readFileAsDataURL } from '../../../services/geminiService';
// FIX: Import PixshopState from the centralized types file.
import { PixshopState } from '../../../types';

export const useImageHistory = (state: PixshopState, onStateChange: (newState: PixshopState) => void) => {
    
    const canUndo = state.historyIndex > 0;
    const canRedo = state.historyIndex < state.history.length - 1;

    const currentImage = state.history[state.historyIndex] ?? null;
    const originalImage = state.history[0] ?? null;

    const addImage = useCallback(async (newImageFile: File) => {
        try {
            const dataUrl = await readFileAsDataURL(newImageFile);
            // When adding a new image after undoing, we clear the 'redo' history
            const newHistory = state.history.slice(0, state.historyIndex + 1);
            onStateChange({
                history: [...newHistory, dataUrl],
                historyIndex: newHistory.length,
            });
        } catch (error) {
            console.error("Failed to read file for history", error);
        }
    }, [state.history, state.historyIndex, onStateChange]);

    const undo = useCallback(() => {
        if (canUndo) {
            onStateChange({ ...state, historyIndex: state.historyIndex - 1 });
        }
    }, [canUndo, state, onStateChange]);

    const redo = useCallback(() => {
        if (canRedo) {
            onStateChange({ ...state, historyIndex: state.historyIndex + 1 });
        }
    }, [canRedo, state, onStateChange]);

    const reset = useCallback(async (initialFile?: File) => {
        if (initialFile) {
            try {
                const dataUrl = await readFileAsDataURL(initialFile);
                onStateChange({ history: [dataUrl], historyIndex: 0 });
            } catch (error) {
                console.error("Failed to read file for reset", error);
            }
        } else if (originalImage) {
            // This case is for the reset button, to go back to the first image
            onStateChange({ history: [originalImage], historyIndex: 0 });
        } else {
            // Full clear if no original image exists
            onStateChange({ history: [], historyIndex: -1 });
        }
    }, [originalImage, onStateChange]);

    return {
        currentImage,
        originalImage,
        addImage,
        undo,
        redo,
        reset,
        canUndo,
        canRedo,
    };
};
