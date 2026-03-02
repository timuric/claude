import { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  useReactFlow,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useStore } from '../store';
import { buildFlowGraph } from '../utils/layout';
import PlanNodeComponent from './PlanNodeComponent';

const nodeTypes: NodeTypes = {
  planNode: PlanNodeComponent,
};

export default function Canvas() {
  const nodes = useStore(s => s.nodes);
  const branches = useStore(s => s.branches);
  const selectedNodeId = useStore(s => s.selectedNodeId);
  const mergeState = useStore(s => s.mergeState);
  const compareState = useStore(s => s.compareState);
  const mode = useStore(s => s.mode);
  const selectNode = useStore(s => s.selectNode);
  const toggleMergeNode = useStore(s => s.toggleMergeNode);

  const { flowNodes, flowEdges } = useMemo(
    () => buildFlowGraph(nodes, branches, selectedNodeId, mergeState.selectedNodeIds, compareState),
    [nodes, branches, selectedNodeId, mergeState.selectedNodeIds, compareState]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: { id: string }) => {
    if (mode === 'merge') {
      toggleMergeNode(node.id);
    } else {
      selectNode(node.id);
    }
  }, [mode, selectNode, toggleMergeNode]);

  const onPaneClick = useCallback(() => {
    if (mode !== 'merge') {
      selectNode(null);
    }
  }, [mode, selectNode]);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        style={{ background: '#020617' }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#1e293b" />
        <Controls
          style={{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: 8,
          }}
        />
        <MiniMap
          style={{
            background: '#0f172a',
            border: '1px solid #334155',
            borderRadius: 8,
          }}
          nodeColor={(node) => {
            const data = node.data as Record<string, unknown>;
            const branch = data?.branch as { color?: string } | undefined;
            return branch?.color || '#64748b';
          }}
          maskColor="rgba(0,0,0,0.7)"
        />
      </ReactFlow>
    </div>
  );
}
