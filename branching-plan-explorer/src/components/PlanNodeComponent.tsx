import { memo, useCallback } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '../utils/layout';
import { NODE_KIND_ICONS } from '../utils/colors';
import { useStore } from '../store';
import { computeNodeScore } from '../utils/scoring';

function PlanNodeComponent({ data, id }: NodeProps) {
  const nodeData = data as unknown as FlowNodeData;
  const { planNode, branch, isSelected, isMergeSelected, isCompareA, isCompareB } = nodeData;
  const selectNode = useStore(s => s.selectNode);
  const toggleCollapse = useStore(s => s.toggleCollapse);
  const weights = useStore(s => s.priorityWeights);
  const mode = useStore(s => s.mode);

  const score = computeNodeScore(planNode.scores, weights);
  const icon = NODE_KIND_ICONS[planNode.kind] || '📋';
  const branchColor = branch?.color || '#64748b';

  const handleClick = useCallback(() => {
    selectNode(id);
  }, [selectNode, id]);

  const handleDoubleClick = useCallback(() => {
    toggleCollapse(id);
  }, [toggleCollapse, id]);

  let borderStyle = `2px solid ${branchColor}`;
  if (isSelected) borderStyle = `3px solid ${branchColor}`;
  if (isMergeSelected) borderStyle = '3px solid #f59e0b';
  if (isCompareA) borderStyle = '3px solid #3b82f6';
  if (isCompareB) borderStyle = '3px solid #ef4444';

  const scoreColor = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';
  const hasChildren = planNode.childIds.length > 0;
  const isCollapsed = planNode.collapsed && hasChildren;

  return (
    <div
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      style={{
        border: borderStyle,
        borderRadius: 12,
        padding: '10px 14px',
        background: isSelected ? '#1e293b' : '#0f172a',
        color: '#e2e8f0',
        minWidth: 200,
        maxWidth: 240,
        cursor: 'pointer',
        boxShadow: isSelected
          ? `0 0 20px ${branchColor}40`
          : '0 2px 8px rgba(0,0,0,0.3)',
        transition: 'all 0.15s ease',
        position: 'relative',
        opacity: mode === 'merge' && !isMergeSelected ? 0.6 : 1,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: branchColor, width: 8, height: 8 }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{ fontSize: 14 }}>{icon}</span>
        <span style={{
          fontSize: 10,
          textTransform: 'uppercase',
          color: branchColor,
          fontWeight: 600,
          letterSpacing: '0.05em',
        }}>
          {planNode.kind.replace('_', ' ')}
        </span>
        <span style={{
          marginLeft: 'auto',
          fontSize: 11,
          fontWeight: 700,
          color: scoreColor,
          background: `${scoreColor}20`,
          padding: '1px 6px',
          borderRadius: 8,
        }}>
          {score}
        </span>
      </div>

      <div style={{
        fontSize: 13,
        fontWeight: 600,
        lineHeight: 1.3,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {planNode.title}
      </div>

      {planNode.description && (
        <div style={{
          fontSize: 11,
          color: '#94a3b8',
          marginTop: 3,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {planNode.description}
        </div>
      )}

      {isCollapsed && (
        <div style={{
          position: 'absolute',
          bottom: -8,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 10,
          background: branchColor,
          color: '#fff',
          padding: '0 6px',
          borderRadius: 6,
          fontWeight: 600,
        }}>
          +{planNode.childIds.length}
        </div>
      )}

      {planNode.kind === 'decision_gate' && planNode.decisionCondition && (
        <div style={{
          fontSize: 10,
          color: '#06b6d4',
          marginTop: 3,
          fontStyle: 'italic',
        }}>
          {planNode.decisionCondition}
        </div>
      )}

      {branch && (
        <div style={{
          position: 'absolute',
          top: -10,
          right: 8,
          fontSize: 9,
          background: branchColor,
          color: '#fff',
          padding: '1px 6px',
          borderRadius: 6,
          fontWeight: 600,
        }}>
          {branch.name}
        </div>
      )}

      <Handle type="source" position={Position.Bottom} style={{ background: branchColor, width: 8, height: 8 }} />
    </div>
  );
}

export default memo(PlanNodeComponent);
