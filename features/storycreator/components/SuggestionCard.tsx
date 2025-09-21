import React from 'react';
import { motion } from 'framer-motion';

interface SuggestionCardProps {
    children: React.ReactNode;
    onSelect: () => void;
}

export const SuggestionCard: React.FC<SuggestionCardProps> = ({ children, onSelect }) => {
    return (
        <motion.button
            onClick={onSelect}
            className="w-full h-full text-left p-3 bg-gray-900/50 border border-gray-700 rounded-md hover:bg-purple-900/50 hover:border-purple-600 transition-all duration-200"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            whileHover={{ y: -2 }}
        >
            {children}
        </motion.button>
    );
};