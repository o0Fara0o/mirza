import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDownIcon } from './icons';

interface SystemPromptModalProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  focusRingColor: string;
  onClose: () => void;
}

export const SystemPromptModal: React.FC<SystemPromptModalProps> = ({
  value,
  onChange,
  placeholder,
  focusRingColor,
  onClose,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  // Prevent clicks inside the modal from closing it
  const handleModalClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={onClose} // Click on backdrop closes modal
    >
      <div
        ref={modalRef}
        onClick={handleModalClick}
        className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl w-full max-w-2xl h-1/3 flex flex-col"
      >
        <div className="p-4 border-b border-gray-700">
          <h3 className="text-lg font-semibold text-gray-200">System Prompt</h3>
          <p className="text-sm text-gray-500">Provide high-level instructions for the model's behavior.</p>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`flex-grow w-full bg-gray-800 p-4 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 ${focusRingColor} resize-none rounded-b-lg`}
          autoFocus
        />
      </div>
    </div>
  );
};

interface CollapsibleInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled: boolean;
  focusRingColor: string;
}

export const CollapsibleInput: React.FC<CollapsibleInputProps> = ({ label, disabled, ...props }) => {
  const [isOpen, setIsOpen] = useState(false);
  const modalRoot = document.getElementById('modal-root');

  if (!modalRoot) return null;

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={disabled}
        className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 disabled:text-gray-600 disabled:cursor-not-allowed"
        aria-expanded={isOpen}
      >
        <span>{label}</span>
        <ChevronDownIcon className={`transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && createPortal(
        <SystemPromptModal {...props} onClose={() => setIsOpen(false)} />,
        modalRoot
      )}
    </div>
  );
};
