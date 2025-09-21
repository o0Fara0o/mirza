import React from 'react';
import { motion, PanInfo } from 'framer-motion';
import { WorkbenchNode as WorkbenchNodeData, Asset, CharacterAsset, SceneAsset, ScriptAsset } from '../../../types';
import { User, Film, Image, FileText, Radio } from 'lucide-react';

interface WorkbenchNodeProps {
    node: WorkbenchNodeData;
    asset: Asset;
    onUpdatePosition: (nodeId: string, position: { x: number, y: number }) => void;
    onSelect: (assetId: string, multiSelect: boolean) => void;
    isSelected: boolean;
    dragConstraintsRef: React.RefObject<HTMLElement>;
    onSetEdgeConnection: (connection: { sourceNodeId: string; mousePos: { x: number, y: number } } | null) => void;
    onAddEdge: (sourceNodeId: string, targetNodeId: string) => void;
}

const getAssetIcon = (assetType: Asset['type']) => {
    switch (assetType) {
        case 'character': return <User className="w-5 h-5 text-gray-400" />;
        case 'scene': return <Film className="w-5 h-5 text-gray-400" />;
        case 'image': return <Image className="w-5 h-5 text-gray-400" />;
        case 'script': return <FileText className="w-5 h-5 text-gray-400" />;
        default: return null;
    }
};

export const WorkbenchNode: React.FC<WorkbenchNodeProps> = ({ 
    node, 
    asset, 
    onUpdatePosition, 
    onSelect, 
    isSelected,
    dragConstraintsRef,
    onSetEdgeConnection,
    onAddEdge,
}) => {
    const hasImage = (asset: Asset): asset is CharacterAsset | SceneAsset => {
        return (asset.type === 'character' || asset.type === 'scene') && !!asset.imageUrl;
    };

    const isScriptPlaying = (asset: Asset): asset is ScriptAsset => {
        return asset.type === 'script' && !!asset.isPlayingAudio;
    }

    const handleConnectionStart = (e: React.PointerEvent) => {
        e.stopPropagation();
        const nodeElement = document.getElementById(node.id);
        if (!nodeElement) return;

        const x = node.position.x + nodeElement.offsetWidth / 2;
        const y = node.position.y + nodeElement.offsetHeight / 2;
        
        onSetEdgeConnection({ sourceNodeId: node.id, mousePos: { x, y } });
    };

    return (
        <motion.div
            id={node.id}
            drag
            dragConstraints={dragConstraintsRef}
            dragMomentum={false}
            onDragEnd={(event, info: PanInfo) => {
                onUpdatePosition(node.id, { x: node.position.x + info.offset.x, y: node.position.y + info.offset.y });
            }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ 
                opacity: 1, 
                scale: 1,
                x: node.position.x,
                y: node.position.y,
            }}
            whileTap={{ scale: 1.1, zIndex: 100, cursor: 'grabbing' }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            onClick={(e) => onSelect(asset.id, e.shiftKey)}
            onMouseUp={(e) => {
                const targetNodeId = (e.target as HTMLElement).closest('.workbench-node')?.id;
                const edgeConnection = (window as any).edgeConnection; // A bit of a hack to get the state
                if (edgeConnection && targetNodeId) {
                    onAddEdge(edgeConnection.sourceNodeId, targetNodeId);
                }
            }}
            onDrop={(e) => {
                e.preventDefault();
                const sourceNodeId = e.dataTransfer.getData("sourceNodeId");
                if (sourceNodeId) {
                    onAddEdge(sourceNodeId, node.id);
                }
            }}
            onDragOver={(e) => e.preventDefault()}
            className={`workbench-node absolute w-48 h-32 bg-gray-800 rounded-lg shadow-lg cursor-grab border-2 transition-colors group
                ${isSelected ? 'border-purple-500 z-10' : 'border-gray-700'}
            `}
        >
            <div className="w-full h-full flex flex-col">
                <div className="flex-grow relative overflow-hidden rounded-t-md">
                    {hasImage(asset) ? (
                        <img src={asset.imageUrl} alt={asset.name} className="w-full h-full object-cover pointer-events-none" />
                    ) : (
                        <div className="w-full h-full bg-gray-900 flex items-center justify-center pointer-events-none">
                            {getAssetIcon(asset.type)}
                        </div>
                    )}
                    {isScriptPlaying(asset) && (
                        <div className="absolute inset-0 bg-purple-900/50 flex items-center justify-center pointer-events-none">
                            <Radio className="w-8 h-8 text-purple-300 animate-pulse" />
                        </div>
                    )}
                </div>
                <div className="flex-shrink-0 p-2 bg-gray-800 rounded-b-md">
                    <p className="text-xs text-white font-semibold truncate pointer-events-none" title={asset.name}>
                        {asset.name}
                    </p>
                </div>
            </div>

            <div 
                onPointerDown={handleConnectionStart}
                className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-purple-500 rounded-full border-2 border-gray-900 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                title="Drag to connect"
            />
        </motion.div>
    );
};