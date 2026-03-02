import type { Node, Edge } from '@xyflow/react';
import type { PlanNode, Branch } from '../types';

const NODE_WIDTH = 220;
const NODE_HEIGHT = 80;
const H_GAP = 60;
const V_GAP = 100;

export interface FlowNodeData {
  planNode: PlanNode;
  branch: Branch | undefined;
  isSelected: boolean;
  isMergeCandidate: boolean;
  isMergeSelected: boolean;
  isCompareA: boolean;
  isCompareB: boolean;
  [key: string]: unknown;
}

/**
 * Convert plan tree to React Flow nodes and edges.
 * Uses a recursive layout algorithm with horizontal spreading.
 */
export function buildFlowGraph(
  nodes: Record<string, PlanNode>,
  branches: Record<string, Branch>,
  selectedNodeId: string | null,
  mergeSelectedIds: string[],
  compareState: { branchA: string | null; branchB: string | null },
): { flowNodes: Node<FlowNodeData>[]; flowEdges: Edge[] } {
  const flowNodes: Node<FlowNodeData>[] = [];
  const flowEdges: Edge[] = [];

  // Find root nodes (no parent)
  const roots = Object.values(nodes).filter(n => n.parentId === null);
  if (roots.length === 0) return { flowNodes, flowEdges };

  // Calculate subtree widths for layout
  const widthCache = new Map<string, number>();

  function getSubtreeWidth(nodeId: string): number {
    if (widthCache.has(nodeId)) return widthCache.get(nodeId)!;
    const node = nodes[nodeId];
    if (!node || node.collapsed || node.childIds.length === 0) {
      widthCache.set(nodeId, NODE_WIDTH);
      return NODE_WIDTH;
    }
    const childrenWidth = node.childIds
      .filter(cid => nodes[cid])
      .reduce((sum, cid) => sum + getSubtreeWidth(cid) + H_GAP, -H_GAP);
    const width = Math.max(NODE_WIDTH, childrenWidth);
    widthCache.set(nodeId, width);
    return width;
  }

  function layoutNode(nodeId: string, x: number, y: number, depth: number) {
    const node = nodes[nodeId];
    if (!node) return;

    const branch = branches[node.branchId];

    flowNodes.push({
      id: nodeId,
      type: 'planNode',
      position: { x, y },
      data: {
        planNode: node,
        branch,
        isSelected: nodeId === selectedNodeId,
        isMergeCandidate: false,
        isMergeSelected: mergeSelectedIds.includes(nodeId),
        isCompareA: compareState.branchA === node.branchId,
        isCompareB: compareState.branchB === node.branchId,
      },
    });

    if (node.parentId) {
      const parentBranch = nodes[node.parentId]?.branchId;
      const isCrossBranch = parentBranch !== node.branchId;
      flowEdges.push({
        id: `${node.parentId}-${nodeId}`,
        source: node.parentId,
        target: nodeId,
        type: 'smoothstep',
        animated: isCrossBranch,
        style: {
          stroke: branch?.color || '#64748b',
          strokeWidth: isCrossBranch ? 2 : 1.5,
          strokeDasharray: isCrossBranch ? '5 5' : undefined,
        },
      });
    }

    if (node.collapsed || node.childIds.length === 0) return;

    const visibleChildren = node.childIds.filter(cid => nodes[cid]);
    const totalWidth = visibleChildren.reduce(
      (sum, cid) => sum + getSubtreeWidth(cid) + H_GAP, -H_GAP
    );
    let childX = x - totalWidth / 2 + NODE_WIDTH / 2;

    for (const childId of visibleChildren) {
      const childWidth = getSubtreeWidth(childId);
      const cx = childX + childWidth / 2 - NODE_WIDTH / 2;
      layoutNode(childId, cx, y + V_GAP + NODE_HEIGHT, depth + 1);
      childX += childWidth + H_GAP;
    }
  }

  // Layout from each root
  let rootX = 0;
  for (const root of roots) {
    const width = getSubtreeWidth(root.id);
    layoutNode(root.id, rootX, 0, 0);
    rootX += width + H_GAP * 2;
  }

  return { flowNodes, flowEdges };
}
