import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface TextFileBraindumpCardProps {
    filename: string;
    summary: string;
    content: string;
    isGeneratingSummary: boolean;
}

export const TextFileBraindumpCard: React.FC<TextFileBraindumpCardProps> = ({ filename, summary, content, isGeneratingSummary }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 w-full">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center text-left">
                <div className="flex-grow">
                    <h4 className="font-semibold text-cyan-400">{filename}</h4>
                    {isGeneratingSummary 
                        ? <p className="text-sm text-gray-500 animate-pulse mt-1">Generating summary...</p>
                        : <p className="text-sm text-gray-400 mt-1">{summary}</p>
                    }
                </div>
                <ChevronDown size={20} className={`text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                    <pre className="whitespace-pre-wrap text-sm text-gray-300 bg-gray-900/50 p-3 rounded-md max-h-60 overflow-y-auto">
                        {content}
                    </pre>
                </div>
            )}
        </div>
    );
};
