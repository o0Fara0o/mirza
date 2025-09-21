import React, { useState } from 'react';
// FIX: Import missing types.
import { Interaction, InteractionType, TextStreamPayload } from '../types';
import { UserIcon, BotIcon, CopyIcon, RerunIcon, SendToImageIcon } from './icons';
import { CodeBlock } from './CodeBlock';

interface TerminalOutputProps {
  interaction: Interaction;
  onRerun?: () => void;
  onSendToImageEditor?: (text: string) => void;
}

const LoadingIndicator: React.FC = () => (
  <div className="flex items-center space-x-2">
    <span className="text-gray-400">processing</span>
    <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0s' }}></div>
    <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
    <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
  </div>
);

const ChatMessage: React.FC<{
  role: 'user' | 'model';
  content: string;
  modelName?: string;
  isLoading?: boolean;
  error?: string;
  onRerun?: () => void;
  onSendToImageEditor?: (text: string) => void;
}> = ({ role, content, modelName, isLoading, error, onRerun, onSendToImageEditor }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const isModel = role === 'model';
    const Icon = isModel ? BotIcon : UserIcon;
    const bubbleColor = isModel ? 'bg-gray-900' : 'bg-transparent';
    const textColor = isModel ? 'text-gray-300' : 'text-cyan-400';
    const authorName = isModel ? modelName || 'Model' : 'User';

    const renderContent = () => {
        if (isLoading && content.length === 0) return <LoadingIndicator />;

        // Don't parse user's prompt, only model's response for code blocks
        if (role !== 'model' || !onSendToImageEditor) {
            return <p className="whitespace-pre-wrap">{content}</p>;
        }

        // Split content by ```...``` blocks, keeping the delimiters
        const parts = content.split(/(```[\s\S]*?```)/g).filter(Boolean);
        
        // If no code blocks, render as plain text
        if (parts.length <= 1) {
            return <p className="whitespace-pre-wrap">{content}{isLoading && <span className="inline-block w-2 h-4 bg-green-400 animate-pulse ml-1"></span>}</p>;
        }

        return (
            <>
                {parts.map((part, index) => {
                    if (part.startsWith('```') && part.endsWith('```')) {
                        const codeBlockContent = part.slice(3, -3);
                        const langMatch = codeBlockContent.match(/^(.*?)\n/);
                        const language = langMatch ? langMatch[1].trim() : null;
                        const code = (langMatch ? codeBlockContent.substring(langMatch[0].length) : codeBlockContent).trim();

                        if (!code) return null;
                        
                        return <CodeBlock key={index} code={code} language={language} onSendToImageEditor={onSendToImageEditor} />;
                    } else {
                        return <p key={index} className="whitespace-pre-wrap my-2">{part}</p>;
                    }
                })}
                {isLoading && <span className="inline-block w-2 h-4 bg-green-400 animate-pulse ml-1"></span>}
            </>
        );
    };

    return (
        <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center border border-gray-700">
                <Icon />
            </div>
            <div className={`flex-grow p-4 rounded-lg ${bubbleColor}`}>
                <div className="flex justify-between items-center mb-2">
                    <p className={`font-semibold text-sm ${textColor}`}>{authorName}</p>
                    {isModel && !isLoading && content && (
                        <div className="flex items-center gap-3">
                             <button onClick={() => onSendToImageEditor?.(content)} className="text-gray-500 hover:text-purple-400" title="Send Full Response to Image Editor">
                                <SendToImageIcon />
                            </button>
                             <button onClick={onRerun} className="text-gray-500 hover:text-cyan-400" title="Rerun">
                                <RerunIcon />
                            </button>
                            <button onClick={handleCopy} className="text-gray-500 hover:text-cyan-400" title="Copy Full Response">
                                <CopyIcon />
                            </button>
                            {copied && <span className="text-xs text-green-400">Copied!</span>}
                        </div>
                    )}
                </div>
                {error ? <p className="text-red-500 whitespace-pre-wrap">Error: {error}</p> 
                      : <div className="text-gray-200 leading-relaxed">
                          {renderContent()}
                        </div>
                }
            </div>
        </div>
    );
};

export const TerminalOutput: React.FC<TerminalOutputProps> = ({ interaction, onRerun, onSendToImageEditor }) => {
  const isText = interaction.type === InteractionType.TEXT;

  if (!isText) {
    // This case should no longer happen based on App.tsx changes
    return null;
  }

  return (
    <div className="space-y-4">
        <ChatMessage role="user" content={interaction.prompt} />
        <ChatMessage 
            role="model" 
            content={(interaction.payload as TextStreamPayload).streamedContent}
            modelName={interaction.model}
            isLoading={interaction.isLoading}
            error={interaction.error}
            onRerun={onRerun}
            onSendToImageEditor={onSendToImageEditor}
        />
    </div>
  );
};
