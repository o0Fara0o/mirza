import React, { useEffect, useRef, useState, FC } from 'react';
import { createPortal } from 'react-dom';
import { LoaderCircle, SendHorizontal, Trash2, X } from 'lucide-react';
import { coDrawImage } from '../../services/geminiService';

interface CoDrawingProps {
    initialImageUrl: string;
    onFinish: (newImageUrl: string) => void;
    onCancel: () => void;
}

const CoDrawing: FC<CoDrawingProps> = ({ initialImageUrl, onFinish, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundImageRef = useRef<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState('#000000');
  const colorInputRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const modalRoot = document.getElementById('modal-root');
  
  const selectedModel = 'gemini-2.5-flash-image-preview';

  useEffect(() => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        backgroundImageRef.current = img;
        drawImageToCanvas();
    };
    img.src = initialImageUrl;
  }, [initialImageUrl]);

  const drawImageToCanvas = () => {
    if (!canvasRef.current || !backgroundImageRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(backgroundImageRef.current, 0, 0, canvas.width, canvas.height);
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoordinates(e);

    if (e.type === 'touchstart') {
      e.preventDefault();
    }

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;

    if (e.type === 'touchmove') {
      e.preventDefault();
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoordinates(e);

    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const resetCanvas = () => {
    drawImageToCanvas();
  };

  const openColorPicker = () => {
    colorInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canvasRef.current || !prompt.trim()) return;
    setIsLoading(true);

    try {
      const canvas = canvasRef.current;
      const dataUrl = canvas.toDataURL('image/png');
      const drawingData = dataUrl.split(',')[1];

      const result = await coDrawImage(prompt, drawingData, 'image/png');

      if (result.editedImage) {
        onFinish(result.editedImage);
      } else {
        throw new Error('The model did not return an image.');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'An unexpected error occurred.');
      setShowErrorModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const preventTouchDefault = (e: TouchEvent) => {
        if (isDrawing) e.preventDefault();
    };
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('touchstart', preventTouchDefault, { passive: false });
      canvas.addEventListener('touchmove', preventTouchDefault, { passive: false });
    }
    return () => {
      if (canvas) {
        canvas.removeEventListener('touchstart', preventTouchDefault);
        canvas.removeEventListener('touchmove', preventTouchDefault);
      }
    };
  }, [isDrawing]);

  return (
    <div className="fixed inset-0 bg-gray-900/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-4 text-gray-200">
        <div className="w-full max-w-6xl h-full flex flex-col">
            <header className="flex-shrink-0 flex justify-between items-center mb-4 gap-4 p-2 bg-gray-800/50 border border-gray-700 rounded-lg">
                <div className="flex items-baseline gap-3">
                    <h2 className="text-xl text-yellow-400">Co-Drawing Mode</h2>
                    <p className="text-xs text-gray-400">Draw on the image and describe your changes.</p>
                </div>

                <div className="flex items-center gap-2">
                     <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 bg-gray-700 text-white font-semibold rounded-md hover:bg-gray-600 transition-colors"
                        disabled={isLoading}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isLoading || !prompt.trim()}
                        className="px-4 py-2 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 disabled:bg-green-800/50 disabled:cursor-not-allowed transition-colors"
                    >
                       {isLoading ? 'Processing...' : 'Finish & Save'}
                    </button>
                </div>
            </header>
            
            <main className="flex-grow flex flex-col md:flex-row gap-4 overflow-hidden">
                <div className="flex-grow flex flex-col items-center justify-center relative">
                    <canvas
                        ref={canvasRef}
                        width={1280}
                        height={720}
                        onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}
                        className="border-2 border-gray-600 w-full h-auto max-h-full object-contain rounded-lg cursor-crosshair bg-white touch-none"
                    />
                </div>
                <div className="w-full md:w-80 lg:w-96 flex-shrink-0 flex flex-col gap-4">
                    <div className="flex items-center justify-between bg-gray-800 rounded-full p-2 shadow-sm border border-gray-700">
                        <div className="text-sm px-3 text-gray-400 truncate">{selectedModel}</div>
                        <div className="flex items-center">
                            <button
                                type="button"
                                className="w-10 h-10 rounded-full overflow-hidden mr-2 flex items-center justify-center border-2 border-gray-700 shadow-sm transition-transform hover:scale-110"
                                onClick={openColorPicker}
                                aria-label="Open color picker"
                                style={{ backgroundColor: penColor }}>
                                <input
                                    ref={colorInputRef} type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)}
                                    className="opacity-0 absolute w-px h-px" aria-label="Select pen color"
                                />
                            </button>
                            <button
                                type="button"
                                onClick={resetCanvas}
                                className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-700 shadow-sm transition-all hover:bg-gray-600 hover:scale-110">
                                <Trash2 className="w-5 h-5 text-gray-300" aria-label="Reset drawing on canvas" />
                            </button>
                        </div>
                    </div>
                     <form onSubmit={handleSubmit} className="w-full h-full flex flex-col">
                        <div className="relative flex-grow flex flex-col">
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Describe the changes you want to see..."
                                className="w-full h-full flex-grow p-3 text-base border-2 border-gray-700 bg-gray-800 text-gray-200 rounded-md focus:ring-2 focus:ring-yellow-500 focus:outline-none transition-all resize-none"
                                required
                            />
                            <button
                                type="submit"
                                disabled={isLoading || !prompt.trim()}
                                className="absolute right-2 bottom-2 p-2 rounded-md bg-yellow-500 text-gray-900 hover:bg-yellow-400 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors">
                                {isLoading ? (
                                    <LoaderCircle className="w-5 h-5 animate-spin" aria-label="Loading" />
                                ) : (
                                    <SendHorizontal className="w-5 h-5" aria-label="Submit" />
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>

        {showErrorModal && modalRoot && createPortal(
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl max-w-md w-full p-6">
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-red-400">Generation Failed</h3>
                        <button onClick={() => setShowErrorModal(false)} className="text-gray-500 hover:text-gray-300">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="font-mono text-gray-300">{errorMessage}</p>
                </div>
            </div>,
            modalRoot
        )}
    </div>
  );
};

export default CoDrawing;