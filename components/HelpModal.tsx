import React from 'react';
import { createPortal } from 'react-dom';
import { XIcon } from './icons';
import { TabID } from './Navigation';
import { motion, AnimatePresence } from 'framer-motion';

const HELP_CONTENT: Record<TabID, { title: string; description: string; tips: string[] }> = {
    workbench: {
        title: 'Workbench',
        description: 'The Workbench is your creative canvas. Drag assets from the library on the left onto the canvas to visualize relationships and build out your project.',
        tips: [
            'Drag assets from the library to the canvas to create nodes.',
            'Click a node to select it and see details in the Mirza Assistant panel on the right.',
            'Hold Shift and click multiple nodes to select them.',
            'With multiple character and scene nodes selected, use the Mirza Assistant to generate a script connecting them.',
            'Drag from the purple dot on a node to connect it to another node.'
        ]
    },
    story: {
        title: 'Story Creator',
        description: 'Mirza Story Creator is an AI co-writer. Start by dropping ideas into the "Braindump", then let Mirza help you craft a synopsis, outline, characters, and scenes.',
        tips: [
            'Add text notes, images, or audio files to the Braindump.',
            'Click "Continue to Synopsis" to have Mirza generate story ideas.',
            'Choose a suggestion to lock it in and move to the next step.',
            'You can edit Mirza\'s directives for each step by clicking the slider icon next to the section title.',
            'Generated characters and scenes can be edited in Pixshop or have their images regenerated.'
        ]
    },
    videogen: {
        title: 'Videogen',
        description: 'Generate short video clips using the Veo model. You can use a text prompt and an optional starting image.',
        tips: [
            'Write a descriptive prompt for the video you want to create.',
            'Optionally, upload a starting image to guide the generation.',
            'Video generation can take several minutes. Be patient!',
            'The generated video will appear on the right and can be downloaded.'
        ]
    },
    voice: {
        title: 'Voice Creator',
        description: 'Design unique character voices by combining different attributes. Once created, you can talk to your character!',
        tips: [
            'Select a character, role, mood, and speaking style.',
            'Click "Generate Image" to visualize your character.',
            'Click "Start Talking" and speak into your microphone to have a conversation.',
            'View the complex system prompt generated for the AI by clicking "View System Prompt".',
            'Try the "Randomize" button for fun combinations!'
        ]
    },
    pastforward: {
        title: 'Past Forward',
        description: 'Create themed photo albums. Upload a photo of a person, and this tool will place them into various AI-generated scenes.',
        tips: [
            'Upload a clear photo of a person as the base image.',
            'Use the default album or create a new one with a custom theme.',
            'Click "Generate All" to create images for all the cards.',
            'Cards are draggable. Double-click an album to open or close it.',
            'Flip a card to see the prompt used and regenerate the image.'
        ]
    },
    tasks: {
        title: 'Task List',
        description: 'A simple to-do list to keep your creative project on track.',
        tips: [
            'Add tasks using the form on the left.',
            'Set an optional due date for your tasks.',
            'Click the checkbox to mark a task as complete.',
            'Completed tasks are moved to a separate list.'
        ]
    }
};

interface HelpModalProps {
    isOpen: boolean;
    onClose: () => void;
    activeTab: TabID;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, activeTab }) => {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return null;
    
    const content = HELP_CONTENT[activeTab];

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={onClose}
                >
                    <motion.div
                        key="modal"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl w-full max-w-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <header className="p-4 border-b border-gray-700 flex justify-between items-center">
                            <h3 className="text-lg font-semibold text-gray-200">
                                Help for: <span className="text-purple-400">{content.title}</span>
                            </h3>
                            <button onClick={onClose} className="text-gray-500 hover:text-gray-200">
                                <XIcon className="w-5 h-5"/>
                            </button>
                        </header>
                        <main className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                            <p className="text-gray-300">{content.description}</p>
                            <div>
                                <h4 className="font-semibold text-gray-200 mb-2">Quick Tips:</h4>
                                <ul className="list-disc list-inside space-y-2 text-sm text-gray-400">
                                    {content.tips.map((tip, index) => (
                                        <li key={index}>{tip}</li>
                                    ))}
                                </ul>
                            </div>
                        </main>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        modalRoot
    );
};
