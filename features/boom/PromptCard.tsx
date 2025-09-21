import React from 'react';
import { PromptCard as PromptCardData } from '../../types';
import { Pencil, Trash2 } from 'lucide-react';

interface PromptCardProps {
    card: PromptCardData;
    onUse: (card: PromptCardData) => void;
    onEdit: (card: PromptCardData) => void;
    onDelete: (id: string) => void;
}

export const PromptCard: React.FC<PromptCardProps> = ({ card, onUse, onEdit, onDelete }) => {
    return (
        <div 
            className="group relative aspect-[3/4] rounded-lg overflow-hidden shadow-lg transition-transform hover:scale-105 cursor-pointer border-2 border-gray-800 hover:border-purple-600"
            onClick={() => onUse(card)}
        >
            <img src={card.imageUrl} alt={card.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
            
            <div className="absolute bottom-0 left-0 p-4 text-white">
                <h3 className="text-lg font-bold">{card.title}</h3>
                <p className="text-xs text-gray-300">{card.description}</p>
            </div>

            <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                    onClick={(e) => { e.stopPropagation(); onEdit(card); }}
                    className="p-2 bg-gray-900/70 rounded-full hover:bg-yellow-500 text-white"
                    title="Edit Card"
                >
                    <Pencil size={14} />
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onDelete(card.id); }}
                    className="p-2 bg-gray-900/70 rounded-full hover:bg-red-500 text-white"
                    title="Delete Card"
                >
                    <Trash2 size={14} />
                </button>
            </div>
        </div>
    );
};
