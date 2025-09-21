import React from 'react';
import { Task } from '../../types';
import { AddTaskForm } from './AddTaskForm';
import { TaskCard } from './TaskCard';
import { SaveStatus } from '../../hooks/useProjectPersistence';

interface TaskListProps {
    tasks: Task[];
    onTasksChange: (tasks: Task[]) => void;
    folderName: string | null;
    onSelectFolder: () => void;
    saveStatus: SaveStatus;
    onManualSave: () => void;
}

export const TaskList: React.FC<TaskListProps> = ({ tasks, onTasksChange, folderName, onSelectFolder, saveStatus, onManualSave }) => {
    
    const handleAddTask = (title: string, dueDate: string | null) => {
        const newTask: Task = {
            id: `task_${Date.now()}`,
            title,
            dueDate,
            isCompleted: false,
        };
        onTasksChange([newTask, ...tasks]);
    };

    const handleToggleTask = (id: string) => {
        onTasksChange(tasks.map(task => 
            task.id === id ? { ...task, isCompleted: !task.isCompleted } : task
        ));
    };
    
    const handleDeleteTask = (id: string) => {
        onTasksChange(tasks.filter(task => task.id !== id));
    };

    const activeTasks = tasks.filter(t => !t.isCompleted);
    const completedTasks = tasks.filter(t => t.isCompleted);

    return (
        <main className="flex-grow flex flex-col md:flex-row gap-8 overflow-hidden">
            <div className="w-full md:w-1/3 lg:w-1/4 flex-shrink-0">
                <AddTaskForm 
                    onAddTask={handleAddTask} 
                    folderName={folderName}
                    onSelectFolder={onSelectFolder}
                    saveStatus={saveStatus}
                    onManualSave={onManualSave}
                />
            </div>

            <div className="flex-grow flex flex-col gap-6 overflow-y-auto">
                <div className="flex-shrink-0">
                    <h2 className="text-xl font-semibold text-purple-400 mb-4">To Do ({activeTasks.length})</h2>
                    <div className="space-y-3 pr-2">
                        {activeTasks.length > 0 ? (
                            activeTasks.map(task => (
                                <TaskCard 
                                    key={task.id} 
                                    task={task} 
                                    onToggle={handleToggleTask} 
                                    onDelete={handleDeleteTask} 
                                />
                            ))
                        ) : (
                            <p className="text-gray-500 text-center py-4">Nothing to do. Add a task!</p>
                        )}
                    </div>
                </div>
                
                <div className="flex-shrink-0">
                    <h2 className="text-xl font-semibold text-gray-500 mb-4">Completed ({completedTasks.length})</h2>
                    <div className="space-y-3 pr-2">
                        {completedTasks.map(task => (
                            <TaskCard 
                                key={task.id} 
                                task={task} 
                                onToggle={handleToggleTask} 
                                onDelete={handleDeleteTask} 
                            />
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
};