import React from 'react';
import { Music4 } from 'lucide-react';

interface AudioBraindumpCardProps {
    filename: string;
    dataUrl: string;
}

export const AudioBraindumpCard: React.FC<AudioBraindumpCardProps> = ({ filename, dataUrl }) => {
    return (
        <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 w-full space-y-3">
            <div className="flex items-center gap-3">
                <Music4 size={20} className="text-cyan-400 flex-shrink-0" />
                <h4 className="font-semibold text-cyan-400 truncate" title={filename}>{filename}</h4>
            </div>
            <audio controls src={dataUrl} className="w-full" />
        </div>
    );
};
