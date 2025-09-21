import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ProjectState } from '../../../hooks/useProjectPersistence';
import { WorkbenchNode as WorkbenchNodeData, Asset } from '../../../types';
import { WorkbenchNode } from './WorkbenchNode';

interface WorkbenchCanvasProps {
    project: ProjectState;
    onAddNode: (assetId: string, position: { x: number, y: number }) => void;
    onUpdateNodePosition: (nodeId: string, position: { x: number, y: number }) => void;
    onSelectAsset: (assetId: string | null, multiSelect: boolean) => void;
    selectedAssetIds: string[];
    canvasRef: React.RefObject<HTMLDivElement>;
    edgeConnection: { sourceNodeId: string; mousePos: { x: number, y: number } } | null;
    onSetEdgeConnection: (connection: { sourceNodeId: string; mousePos: { x: number, y: number } } | null) => void;
    onAddEdge: (sourceNodeId: string, targetNodeId: string) => void;
}

const ConnectionLine: React.FC<{ from: { x: number, y: number }, to: { x: number, y: number }, isTemporary?: boolean }> = ({ from, to, isTemporary = false }) => (
    <motion.line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={isTemporary ? "#a78bfa" : "#4b5563"}
        strokeWidth="2"
        strokeDasharray={isTemporary ? "4 4" : "0"}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3 }}
    />
);


export const WorkbenchCanvas: React.FC<WorkbenchCanvasProps> = ({ 
    project, 
    onAddNode, 
    onUpdateNodePosition, 
    onSelectAsset, 
    selectedAssetIds,
    canvasRef,
    edgeConnection,
    onSetEdgeConnection,
    onAddEdge
}) => {
    const nodePositions = useMemo(() => {
        const map = new Map<string, { x: number; y: number }>();
        project.workbench.nodes.forEach(node => {
            const nodeElement = document.getElementById(node.id);
            const x = node.position.x + (nodeElement ? nodeElement.offsetWidth / 2 : 96);
            const y = node.position.y + (nodeElement ? nodeElement.offsetHeight / 2 : 64);
            map.set(node.id, { x, y });
        });
        return map;
    }, [project.workbench.nodes]);

    const findAssetById = (assetId: string): Asset | undefined => {
        const allAssets: Asset[] = [
            ...project.assets.characters,
            ...project.assets.scenes,
            ...project.assets.images,
            ...project.assets.scripts,
        ];
        return allAssets.find(a => a.id === assetId);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const assetId = e.dataTransfer.getData("assetId");
        if (!assetId || !canvasRef.current) return;

        const canvasRect = canvasRef.current.getBoundingClientRect();
        const dropPosition = {
            x: e.clientX - canvasRect.left - 96, // adjust for half of node width
            y: e.clientY - canvasRect.top - 64,  // adjust for half of node height
        };
        
        onAddNode(assetId, dropPosition);
    };

    return (
        <motion.div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="w-full h-full bg-grid-white/[0.05] rounded-lg relative"
        >
            <svg className="absolute w-full h-full pointer-events-none">
                {project.workbench.edges.map(edge => {
                    const from = nodePositions.get(edge.sourceNodeId);
                    const to = nodePositions.get(edge.targetNodeId);
                    if (from && to) {
                        return <ConnectionLine key={edge.id} from={from} to={to} />;
                    }
                    return null;
                })}
                {edgeConnection && nodePositions.get(edgeConnection.sourceNodeId) && (
                    <ConnectionLine
                        from={nodePositions.get(edgeConnection.sourceNodeId)!}
                        to={edgeConnection.mousePos}
                        isTemporary
                    />
                )}
            </svg>

            {project.workbench.nodes.map(node => {
                const asset = findAssetById(node.assetId);
                if (!asset) return null; // Don't render node if asset is deleted
                
                return (
                    <WorkbenchNode
                        key={node.id}
                        node={node}
                        asset={asset}
                        onUpdatePosition={onUpdateNodePosition}
                        onSelect={onSelectAsset}
                        isSelected={selectedAssetIds.includes(node.assetId)}
                        dragConstraintsRef={canvasRef}
                        onSetEdgeConnection={onSetEdgeConnection}
                        onAddEdge={onAddEdge}
                    />
                );
            })}
        </motion.div>
    );
};