import React from 'react';
import { Task } from '../../types';
import { Check, Trash2, CalendarDays } from 'lucide-react';

interface TaskCardProps {
    task: Task;
    onToggle: (id: string) => void;
    onDelete: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onToggle, onDelete }) => {
    
    const getDueDateInfo = () => {
        if (!task.dueDate) return { text: null, isOverdue: false };
        
        const dueDate = new Date(task.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Compare dates only, ignoring time
        
        const isOverdue = !task.isCompleted && dueDate < today;
        const formattedDate = dueDate.toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
        
        return { text: formattedDate, isOverdue };
    };

    const { text: dueDateText, isOverdue } = getDueDateInfo();

    const cardClasses = `
        flex items-center gap-4 p-4 rounded-lg border
        transition-all duration-300 ease-in-out group
        ${task.isCompleted 
            ? 'bg-gray-800/40 border-gray-800' 
            : 'bg-gray-800 border-gray-700 hover:border-purple-600'}
    `;

    const titleClasses = `
        flex-grow font-semibold transition-colors duration-300
        ${task.isCompleted ? 'line-through text-gray-500' : 'text-gray-200'}
    `;

    const dueDateClasses = `
        flex items-center gap-1.5 text-xs
        ${isOverdue ? 'text-red-400' : 'text-gray-400'}
    `;

    return (
        <div className={cardClasses}>
            <button
                onClick={() => onToggle(task.id)}
                className={`w-6 h-6 rounded flex-shrink-0 border-2 flex items-center justify-center transition-all duration-200
                    ${task.isCompleted 
                        ? 'bg-purple-600 border-purple-600' 
                        : 'border-gray-500 group-hover:border-purple-500'}`}
                aria-label={task.isCompleted ? 'Mark task as incomplete' : 'Mark task as complete'}
            >
                <Check className={`w-4 h-4 text-white transition-transform duration-200 ${task.isCompleted ? 'scale-100' : 'scale-0'}`} />
            </button>

            <div className="flex-grow">
                <p className={titleClasses}>{task.title}</p>
                {dueDateText && (
                    <div className={dueDateClasses}>
                        <CalendarDays size={12} />
                        <span>{dueDateText}</span>
                        {isOverdue && <span className="font-bold">(Overdue)</span>}
                    </div>
                )}
            </div>

            <button 
                onClick={() => onDelete(task.id)}
                className="text-gray-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                aria-label={`Delete task: ${task.title}`}
            >
                <Trash2 size={18} />
            </button>
        </div>
    );
};