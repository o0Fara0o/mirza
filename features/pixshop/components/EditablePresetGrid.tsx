import React, { useState, useRef, useEffect } from 'react';
import { Preset } from '../types';

interface EditablePresetGridProps {
    presets: Preset[];
    onSelect: (prompt: string) => void;
    isLoading: boolean;
    onUpdate: (id: string, name: string, prompt: string) => void;
    onAdd: () => Preset; // Returns new Preset
    onDelete: (id: string) => void;
}

export const EditablePresetGrid: React.FC<EditablePresetGridProps> = ({ presets, onSelect, isLoading, onUpdate, onAdd, onDelete }) => {
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editData, setEditData] = useState({ name: '', prompt: '' });
    const nameInputRef = useRef<HTMLInputElement>(null);
    const clickTimeoutRef = useRef<number | null>(null);

    // Clean up timer on unmount
    useEffect(() => {
        return () => {
            if (clickTimeoutRef.current) {
                clearTimeout(clickTimeoutRef.current);
            }
        };
    }, []);

    // Focus input when editing starts
    useEffect(() => {
        if (editingId) {
            // Use a timeout to ensure the element is in the DOM and ready for focus
            // after the state update and re-render, which prevents an immediate blur
            // when creating a new preset.
            const timerId = setTimeout(() => {
                nameInputRef.current?.focus();
                nameInputRef.current?.select();
            }, 0);
            return () => clearTimeout(timerId);
        }
    }, [editingId]);

    const handleStartEdit = (preset: Preset) => {
        setEditingId(preset.id);
        setEditData({ name: preset.name, prompt: preset.prompt });
    };

    const handleSaveEdit = (id: string) => {
        if (editData.name.trim() && editData.prompt.trim()) {
            onUpdate(id, editData.name.trim(), editData.prompt.trim());
        }
        setEditingId(null);
    };

    const handleDelete = (id: string) => {
        onDelete(id);
        setEditingId(null);
    };
    
    const handleAddAndEdit = () => {
        const newPreset = onAdd();
        handleStartEdit(newPreset);
    };

    const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
        if (e.key === 'Enter' && !e.shiftKey) { // Allow shift+enter in textarea
            e.preventDefault();
            handleSaveEdit(id);
        }
        if (e.key === 'Escape') {
            setEditingId(null);
        }
    };
    
    const handleEditorBlur = (e: React.FocusEvent<HTMLDivElement>) => {
        // If the new focused element (relatedTarget) is not a child of the current element,
        // then we have truly blurred out of the component.
        if (editingId && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
            handleSaveEdit(editingId);
        }
    };

    const handleSingleClick = (prompt: string) => {
        // When a click event fires, it might be the first click of a double-click.
        // The second click event will also fire this handler. To prevent multiple
        // timers, we clear any previously scheduled single-click action before
        // setting a new one.
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
        }

        clickTimeoutRef.current = window.setTimeout(() => {
            if (!isLoading) {
                onSelect(prompt);
            }
        }, 250); // Delay to differentiate single from double clicks.
    };

    const handleDoubleClick = (preset: Preset) => {
        // A double-click has occurred. We must cancel the pending single-click action
        // that was scheduled by the second click event.
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
            clickTimeoutRef.current = null;
        }

        // Proceed with the double-click action (editing).
        if (!isLoading) {
            handleStartEdit(preset);
        }
    };

    return (
        <div className="grid grid-cols-2 gap-2">
            {presets.map(preset => (
                <div key={preset.id} className="relative">
                    {editingId === preset.id ? (
                        <div 
                            onBlur={handleEditorBlur}
                            className="flex flex-col gap-1 p-2 bg-gray-900 rounded-md border border-purple-500 z-10 relative"
                        >
                           <div className="flex items-center">
                             <input
                                ref={nameInputRef}
                                type="text"
                                value={editData.name}
                                onChange={e => setEditData(d => ({ ...d, name: e.target.value }))}
                                onKeyDown={e => handleKeyDown(e, preset.id)}
                                className="w-full bg-gray-700 text-white text-sm rounded-md p-1 focus:outline-none"
                             />
                             <button 
                                onMouseDown={(e) => e.preventDefault()} // Prevents input from blurring on click
                                onDoubleClick={() => handleDelete(preset.id)} 
                                className="ml-1 px-1 text-red-400 hover:text-red-600 text-lg font-mono"
                                title="Double-click to delete"
                              >
                                *
                              </button>
                           </div>
                           <textarea
                                value={editData.prompt}
                                onChange={e => setEditData(d => ({ ...d, prompt: e.target.value }))}
                                onKeyDown={e => handleKeyDown(e, preset.id)}
                                className="w-full bg-gray-700 text-gray-300 text-xs rounded-md p-1 h-16 resize-none focus:outline-none"
                           />
                        </div>
                    ) : (
                        <button
                            onClick={() => handleSingleClick(preset.prompt)}
                            onDoubleClick={() => handleDoubleClick(preset)}
                            disabled={isLoading}
                            className="w-full h-full p-3 bg-gray-700/50 text-gray-300 text-sm rounded-md hover:bg-gray-700 disabled:opacity-50 transition-colors text-center"
                            title={preset.prompt}
                        >
                            {preset.name}
                        </button>
                    )}
                </div>
            ))}
            <button
                onDoubleClick={handleAddAndEdit}
                disabled={isLoading}
                className="w-full h-full p-3 bg-gray-700/50 text-gray-400 text-sm rounded-md hover:bg-gray-700 hover:text-gray-300 disabled:opacity-50 transition-colors text-center"
                title="Double-click to customize a new preset"
            >
                New Button
            </button>
        </div>
    );
};
