import React from 'react';
import { StudioIcon, SaveIcon, VideoIcon, BookTextIcon, CheckSquareIcon, ClockIcon, MicIcon, HelpCircleIcon } from './icons';
import { SaveStatus } from '../hooks/useProjectPersistence';

export type TabID = 'workbench' | 'story' | 'videogen' | 'voice' | 'pastforward' | 'tasks';

interface Tab {
    id: TabID;
    label: string;
    icon: React.ReactNode;
}

const TABS: Tab[] = [
    { id: 'workbench', label: 'Workbench', icon: <StudioIcon /> },
    { id: 'story', label: 'Story', icon: <BookTextIcon /> },
    { id: 'videogen', label: 'Videogen', icon: <VideoIcon /> },
    { id: 'voice', label: 'Voice', icon: <MicIcon /> },
    { id: 'pastforward', label: 'Past Forward', icon: <ClockIcon /> },
    { id: 'tasks', label: 'Tasks', icon: <CheckSquareIcon /> },
];

interface NavigationProps {
    activeTab: TabID;
    onTabChange: (tab: TabID) => void;
    onHelpClick: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange, onHelpClick }) => {
    return (
        <header className="flex-shrink-0 mb-4 flex flex-col sm:flex-row justify-between items-center gap-4 px-4 py-3 bg-gradient-to-r from-gray-900 to-gray-800 rounded-lg shadow-lg">
             <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 hidden sm:block truncate hover:opacity-80 transition-opacity">
                Gemini Creative Console
             </h1>
            <nav className="flex items-center gap-3 p-2 bg-black/30 rounded-xl backdrop-blur-sm border border-gray-700/50 shadow-inner">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => onTabChange(tab.id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900
                            ${activeTab === tab.id
                                ? 'bg-purple-600 text-white'
                                : 'text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                            }
                        `}
                        aria-current={activeTab === tab.id ? 'page' : undefined}
                    >
                        {tab.icon}
                        <span className="hidden md:inline">{tab.label}</span>
                    </button>
                ))}
            </nav>
            <div className="hidden sm:flex items-center justify-end sm:w-48">
                 <button 
                    onClick={onHelpClick} 
                    className="text-gray-500 hover:text-purple-400 transition-colors p-2"
                    title="Help"
                    aria-label="Help"
                >
                    <HelpCircleIcon />
                </button>
            </div>
        </header>
    );
};
