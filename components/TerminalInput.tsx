import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { SendIcon } from './icons';
import { SystemPromptModal } from './CollapsibleInput';

interface TerminalInputProps {
  onSubmit: (prompt: string) => void;
  placeholder: string;
  disabled: boolean;
  availableModels: string[];
  selectedModel: string;
  onModelChange: (model: string) => void;
  systemPrompt: string;
  onSystemPromptChange: (prompt: string) => void;
  title: string;
  subtitle: string;
}

export const TerminalInput: React.FC<TerminalInputProps> = ({ 
  onSubmit, 
  placeholder, 
  disabled, 
  availableModels, 
  selectedModel, 
  onModelChange,
  systemPrompt,
  onSystemPromptChange,
  title,
  subtitle
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isSystemPromptModalOpen, setIsSystemPromptModalOpen] = useState(false);
  const modalRoot = document.getElementById('modal-root');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onSubmit(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div 
        className="flex justify-between items-center cursor-pointer"
        onDoubleClick={() => setIsSystemPromptModalOpen(true)}
        title="Double-click to edit System Prompt"
      >
        <div className="flex items-baseline gap-3">
            <h2 className="text-xl text-cyan-400">{title}</h2>
            <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
      </div>
       {isSystemPromptModalOpen && modalRoot && createPortal(
        <SystemPromptModal 
            value={systemPrompt}
            onChange={onSystemPromptChange}
            placeholder="e.g., You are a helpful assistant that rhymes."
            focusRingColor="focus:ring-cyan-500"
            onClose={() => setIsSystemPromptModalOpen(false)}
        />,
        modalRoot
      )}
      <div className="flex flex-col sm:flex-row items-start gap-2">
        <div className="w-full sm:w-auto">
          <select
            value={selectedModel}
            onChange={(e) => onModelChange(e.target.value)}
            disabled={disabled}
            className="w-full sm:w-auto bg-gray-800 border border-gray-700 text-gray-200 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            aria-label="Select text model"
          >
            {availableModels.map(model => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
        </div>
        <form onSubmit={handleSubmit} className="flex items-start w-full bg-gray-800 border border-gray-700 rounded-md focus-within:ring-2 focus-within:ring-cyan-500 transition-shadow duration-200">
          <span className="text-cyan-400 pl-3 pr-2 select-none pt-2">&gt;</span>
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="flex-grow bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none py-2 resize-y"
            autoComplete="off"
            rows={3}
          />
          <button
            type="submit"
            disabled={disabled || !inputValue.trim()}
            className="p-2 text-gray-400 hover:text-cyan-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
            aria-label="Submit prompt"
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );
};
