import React, { useState, useCallback, useRef } from 'react';
import { ProjectState } from '../../hooks/useProjectPersistence';
import { Asset, WorkbenchNode, WorkbenchEdge } from '../../types';
import { AssetLibrary } from './components/AssetLibrary';
import { MirzaAssistantPanel } from './components/MirzaAssistantPanel';
import { WorkbenchCanvas } from './components/WorkbenchCanvas';

interface WorkbenchProps {
    project: ProjectState;
    onStateChange: (updater: (draft: ProjectState) => void) => void;
}

const findAssetInState = (projectState: ProjectState, assetId: string): Asset | null => {
    const allAssets = [
        ...projectState.assets.characters,
        ...projectState.assets.scenes,
        ...projectState.assets.images,
        ...projectState.assets.scripts,
    ];
    return allAssets.find(asset => asset.id === assetId) || null;
}

export const Workbench: React.FC<WorkbenchProps> = ({ project, onStateChange }) => {
    const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
    const [edgeConnection, setEdgeConnection] = useState<{ sourceNodeId: string; mousePos: { x: number, y: number } } | null>(null);
    const canvasRef = useRef<HTMLDivElement>(null);

    const selectedAssets = selectedAssetIds.map(id => findAssetInState(project, id)).filter((a): a is Asset => a !== null);
    
    const handleSelectAsset = (id: string | null, multiSelect = false) => {
        if (id === null) {
            setSelectedAssetIds([]);
            return;
        }
        
        setSelectedAssetIds(prev => {
            if (multiSelect) {
                if (prev.includes(id)) {
                    return prev.filter(prevId => prevId !== id); // deselect
                } else {
                    return [...prev, id]; // add to selection
                }
            }
            return [id]; // single select
        });
    };

    const handleAddNodeToCanvas = useCallback((assetId: string, dropPosition: { x: number, y: number }) => {
        onStateChange(draft => {
            if (draft.workbench.nodes.find(n => n.assetId === assetId)) {
                const node = draft.workbench.nodes.find(n => n.assetId === assetId);
                if (node) setSelectedAssetIds([node.assetId]);
                return;
            };

            const asset = findAssetInState(draft, assetId);
            if (!asset) return;

            const newNode: WorkbenchNode = {
                id: `node_${Date.now()}`,
                assetId: asset.id,
                assetType: asset.type,
                position: dropPosition,
            };
            draft.workbench.nodes.push(newNode);
            setSelectedAssetIds([asset.id]);
        });
    }, [onStateChange]);

    const handleUpdateNodePosition = useCallback((nodeId: string, newPosition: { x: number, y: number }) => {
        onStateChange(draft => {
            const node = draft.workbench.nodes.find(n => n.id === nodeId);
            if (node) {
                node.position = newPosition;
            }
        });
    }, [onStateChange]);

    const handleAddEdge = useCallback((sourceNodeId: string, targetNodeId: string) => {
        if (sourceNodeId === targetNodeId) return;
        onStateChange(draft => {
            // Prevent duplicate edges
            const exists = draft.workbench.edges.some(e => 
                (e.sourceNodeId === sourceNodeId && e.targetNodeId === targetNodeId) ||
                (e.sourceNodeId === targetNodeId && e.targetNodeId === sourceNodeId)
            );
            if (exists) return;

            const newEdge: WorkbenchEdge = {
                id: `edge_${Date.now()}`,
                sourceNodeId,
                targetNodeId,
            };
            draft.workbench.edges.push(newEdge);
        });
    }, [onStateChange]);

    return (
        <div className="flex h-full p-4 border border-gray-800 rounded-lg bg-gray-900/50 gap-4">
            <div className="w-64 flex-shrink-0 pr-4 border-r border-gray-700">
                <AssetLibrary 
                    project={project} 
                    onStateChange={onStateChange}
                    selectedAssetIds={selectedAssetIds}
                    onSelectAsset={handleSelectAsset}
                />
            </div>
            <div 
                className="flex-grow flex items-center justify-center relative" 
                ref={canvasRef}
                onMouseMove={(e) => {
                    if (edgeConnection && canvasRef.current) {
                        const rect = canvasRef.current.getBoundingClientRect();
                        setEdgeConnection(prev => ({ ...prev!, mousePos: { x: e.clientX - rect.left, y: e.clientY - rect.top } }));
                    }
                }}
                onMouseUp={() => setEdgeConnection(null)}
                onClick={(e) => {
                    if (e.target === canvasRef.current) {
                        handleSelectAsset(null);
                    }
                }}
            >
                 <WorkbenchCanvas
                    project={project}
                    onAddNode={handleAddNodeToCanvas}
                    onUpdateNodePosition={handleUpdateNodePosition}
                    onSelectAsset={handleSelectAsset}
                    selectedAssetIds={selectedAssetIds}
                    canvasRef={canvasRef}
                    edgeConnection={edgeConnection}
                    onSetEdgeConnection={setEdgeConnection}
                    onAddEdge={handleAddEdge}
                 />
            </div>
            <div className="w-80 flex-shrink-0 pl-4 border-l border-gray-700">
                <MirzaAssistantPanel 
                    assets={selectedAssets}
                    onStateChange={onStateChange}
                    project={project}
                />
            </div>
        </div>
    );
};