import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, RefreshCw } from 'lucide-react';

interface SystemPromptEditorModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    prompt: string;
    defaultPrompt: string;
    onSave: (newPrompt: string) => void;
    onReset: () => void;
}

export const SystemPromptEditorModal: React.FC<SystemPromptEditorModalProps> = ({
    isOpen,
    onClose,
    title,
    prompt,
    defaultPrompt,
    onSave,
    onReset
}) => {
    const [editedPrompt, setEditedPrompt] = useState(prompt);

    useEffect(() => {
        if (isOpen) {
            setEditedPrompt(prompt);
        }
    }, [isOpen, prompt]);

    const handleSave = () => {
        onSave(editedPrompt);
        onClose();
    };

    const handleReset = () => {
        setEditedPrompt(defaultPrompt);
    };

    if (!isOpen) return null;

    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return null;

    return createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div
                className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl w-full max-w-2xl flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                <header className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-200">
                        Edit Directives for: <span className="text-purple-400">{title}</span>
                    </h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-200"><X size={20} /></button>
                </header>

                <main className="p-4">
                    <textarea
                        value={editedPrompt}
                        onChange={(e) => setEditedPrompt(e.target.value)}
                        className="w-full h-64 bg-gray-800 p-3 text-sm text-gray-200 placeholder-gray-500 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
                    />
                </main>

                <footer className="p-4 border-t border-gray-700 flex justify-between items-center">
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600"
                    >
                        <RefreshCw size={16} /> Reset to Default
                    </button>
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 transition-colors"
                    >
                        <Save size={16} /> Save & Close
                    </button>
                </footer>
            </div>
        </div>,
        modalRoot
    );
};
