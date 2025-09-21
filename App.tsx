import React, { useState, useCallback } from 'react';
import { useProjectPersistence, ProjectState } from './hooks/useProjectPersistence';
import { VoiceCreatorState } from './types';
import { ProjectWelcome } from './components/ProjectWelcome';
import { Navigation, TabID } from './components/Navigation';
import { Workbench } from './features/workbench/Workbench';
import { VideoGenerator } from './features/videogen/VideoGenerator';
import { TaskList } from './features/tasks/TaskList';
import { PastForward } from './features/pastforward/PastForward';
import { VoiceCreator } from './features/voicecreator/VoiceCreator';
import { StoryCreator } from './features/storycreator/StoryCreator';
import { HelpModal } from './components/HelpModal';

const App: React.FC = () => {
    console.log('Environment check:', {
        VITE_GEMINI_API_KEY: process.env.VITE_GEMINI_API_KEY,
        defined: !!process.env.VITE_GEMINI_API_KEY
    });
    
    const { project, setProject, isLoaded, selectProjectFolder, folderName, isSupported, saveStatus, manualSave } = useProjectPersistence({});
    const [activeTab, setActiveTab] = useState<TabID>('workbench');
    const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);

    const setProjectState = useCallback((updater: (draft: ProjectState) => void) => {
        setProject(currentProject => {
            const draft = { ...currentProject };
            updater(draft);
            return draft;
        });
    }, [setProject]);

    const handleVoiceCreatorStateChange = useCallback((updater: (draft: VoiceCreatorState) => void) => {
        setProjectState(draft => {
            const voiceDraft = { ...draft.voiceCreatorState };
            updater(voiceDraft);
            draft.voiceCreatorState = voiceDraft;
        });
    }, [setProjectState]);

    const renderActiveTab = () => {
        switch (activeTab) {
            case 'workbench':
                return <Workbench project={project} onStateChange={setProjectState} />;
            case 'story':
                return <StoryCreator project={project} onStateChange={setProjectState} />;
            case 'videogen':
                 return (
                    <VideoGenerator
                        prompt={project.videoGenPrompt}
                        onPromptChange={(p) => setProjectState(draft => { draft.videoGenPrompt = p; })}
                        imageDataUrl={project.videoGenImageDataUrl}
                        onImageDataUrlChange={(url) => setProjectState(draft => { draft.videoGenImageDataUrl = url; })}
                    />
                );
            case 'voice':
                return <VoiceCreator 
                    state={project.voiceCreatorState} 
                    onStateChange={handleVoiceCreatorStateChange} 
                />;
            case 'pastforward':
                return <PastForward project={project} onStateChange={setProjectState} />;
            case 'tasks':
                return <TaskList 
                    tasks={project.tasks} 
                    onTasksChange={(tasks) => setProjectState(draft => { draft.tasks = tasks; })}
                    folderName={folderName}
                    onSelectFolder={selectProjectFolder}
                    saveStatus={saveStatus}
                    onManualSave={manualSave}
                />;
            default:
                return null;
        }
    };

    if (!isLoaded) {
        return <div className="h-screen w-screen bg-gray-900 flex items-center justify-center"><div className="w-8 h-8 border-4 border-t-purple-500 border-gray-700 rounded-full animate-spin"></div></div>;
    }
    
    if (isSupported && !folderName) {
        return <ProjectWelcome onSelectFolder={selectProjectFolder} isSupported={isSupported} />;
    }

    return (
        <div className="bg-gray-900 text-gray-200 h-screen font-mono flex flex-col p-4 md:p-8 overflow-hidden">
            <Navigation 
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onHelpClick={() => setIsHelpModalOpen(true)}
            />
            <div className="flex-grow overflow-hidden">
                {renderActiveTab()}
            </div>
             <HelpModal 
                isOpen={isHelpModalOpen}
                onClose={() => setIsHelpModalOpen(false)}
                activeTab={activeTab}
            />
        </div>
    );
};

export default App;
