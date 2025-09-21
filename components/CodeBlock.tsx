import React, { useState } from 'react';
import { CopyIcon, SendToImageIcon } from './icons';

interface CodeBlockProps {
  code: string;
  language?: string | null;
  onSendToImageEditor: (text: string) => void;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, language, onSendToImageEditor }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSend = () => {
    onSendToImageEditor(code);
  };

  return (
    <div className="bg-black/50 rounded-lg my-2 border border-gray-700 relative text-sm">
      <div className="flex justify-between items-center px-3 py-1 bg-gray-800/50 rounded-t-lg border-b border-gray-700">
        <span className="text-xs text-gray-400">{language || 'code'}</span>
        <div className="flex items-center gap-3">
          <button onClick={handleSend} className="text-gray-400 hover:text-purple-400" title="Send to Image Editor">
            <SendToImageIcon />
          </button>
          <button onClick={handleCopy} className="text-gray-400 hover:text-cyan-400" title="Copy code">
            <CopyIcon />
          </button>
          {copied && <span className="text-xs text-green-400 transition-opacity duration-300">Copied!</span>}
        </div>
      </div>
      <pre className="p-3 text-gray-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
        <code>{code}</code>
      </pre>
    </div>
  );
};
