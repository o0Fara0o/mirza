import React, { useState } from 'react';
import { FolderIcon, SaveIcon } from '../../components/icons';
import { SaveStatus } from '../../hooks/useProjectPersistence';


interface AddTaskFormProps {
    onAddTask: (title: string, dueDate: string | null) => void;
    folderName: string | null;
    onSelectFolder: () => void;
    saveStatus: SaveStatus;
    onManualSave: () => void;
}

const SaveStatusIndicator: React.FC<{ status: SaveStatus }> = ({ status }) => {
    if (status === 'idle') return <div className="h-5"></div>; // Placeholder for alignment

    const config = {
        saving: { text: 'Saving...', color: 'text-yellow-400 animate-pulse' },
        saved: { text: 'Saved', color: 'text-green-400' },
        error: { text: 'Error', color: 'text-red-400' },
    }[status];
    
    return (
        <div key={status} className={`flex items-center justify-center gap-1.5 text-xs ${config.color}`}>
            <span>{config.text}</span>
        </div>
    );
};


export const AddTaskForm: React.FC<AddTaskFormProps> = ({ onAddTask, folderName, onSelectFolder, saveStatus, onManualSave }) => {
    const [title, setTitle] = useState('');
    const [dueDate, setDueDate] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;
        
        const date = dueDate ? new Date(dueDate) : null;
        // Adjust for timezone offset to store date correctly
        const isoDate = date ? new Date(date.getTime() - (date.getTimezoneOffset() * -60000)).toISOString() : null;
        
        onAddTask(title.trim(), isoDate);
        setTitle('');
        setDueDate('');
    };

    return (
        <div className="p-4 bg-gray-800/50 border border-gray-700 rounded-lg flex flex-col gap-4 sticky top-4">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold text-gray-300">Add New Task</h2>
                <div className="flex flex-col gap-1">
                    <label htmlFor="task-title" className="text-sm text-gray-400">Title</label>
                    <input
                        id="task-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Deploy to production"
                        required
                        className="w-full bg-gray-900 p-2 text-gray-200 placeholder-gray-500 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="task-due-date" className="text-sm text-gray-400">Due Date (Optional)</label>
                    <input
                        id="task-due-date"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full bg-gray-900 p-2 text-gray-200 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                </div>
                <button
                    type="submit"
                    className="w-full mt-2 px-4 py-2.5 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-gray-600 transition-colors"
                    disabled={!title.trim()}
                >
                    Add Task
                </button>
            </form>

            <div className="mt-2 pt-4 border-t border-gray-700">
                <h3 className="text-sm font-semibold text-gray-300 mb-2">Project Settings</h3>
                <div className="space-y-2">
                    <div className="p-2 bg-gray-900 border border-gray-600 rounded-md">
                        <label className="text-xs text-gray-500">Project Location</label>
                        <p className="text-sm text-gray-300 truncate" title={folderName || ''}>
                            {folderName || 'Browser Storage'}
                        </p>
                    </div>
                    <button 
                        onClick={onSelectFolder}
                        className="w-full flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-gray-200 transition-colors p-2 rounded-md bg-gray-900 border border-gray-600 hover:bg-gray-800"
                        title="Change Project Folder"
                    >
                        <FolderIcon />
                        Change Folder
                    </button>
                    <button
                        onClick={onManualSave}
                        disabled={saveStatus === 'saving'}
                        className="w-full flex items-center justify-center gap-2 text-sm text-gray-300 hover:text-white transition-colors p-2 rounded-md bg-gray-700 border border-gray-600 hover:bg-gray-600 disabled:opacity-50"
                        title="Save Project Now"
                    >
                        <SaveIcon />
                        <span>Save Project</span>
                    </button>
                    <SaveStatusIndicator status={saveStatus} />
                </div>
            </div>
        </div>
    );
};
