import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type {
  PlanNode, Branch, Snapshot, AppMode, CompareState,
  MergeState, ChatMessage, NodeKind, PriorityWeights,
  ScoreVector, ProbeResult,
} from '../types';
import { DEFAULT_SCORES, DEFAULT_WEIGHTS, computeBranchScore, applyProbeImpact, normalizeWeights } from '../utils/scoring';
import { nextBranchColor } from '../utils/colors';

interface AppState {
  // Data
  nodes: Record<string, PlanNode>;
  branches: Record<string, Branch>;
  snapshots: Snapshot[];
  chatMessages: ChatMessage[];

  // UI State
  mode: AppMode;
  selectedNodeId: string | null;
  compareState: CompareState;
  mergeState: MergeState;
  priorityWeights: PriorityWeights;
  prioritySliders: PriorityWeights;
  sidebarTab: 'detail' | 'scoring' | 'chat' | 'history';

  // Actions
  initializePlan: (title: string) => void;
  addNode: (parentId: string, kind: NodeKind, title: string, description?: string) => string;
  updateNode: (id: string, updates: Partial<Pick<PlanNode, 'title' | 'description' | 'kind' | 'scores' | 'decisionCondition'>>) => void;
  deleteNode: (id: string) => void;
  toggleCollapse: (id: string) => void;
  selectNode: (id: string | null) => void;

  // Branching
  createBranch: (fromNodeId: string, name: string, description?: string) => string;
  getBranchNodes: (branchId: string) => string[];

  // Comparison & Merge
  setMode: (mode: AppMode) => void;
  setCompare: (update: Partial<CompareState>) => void;
  setMerge: (update: Partial<MergeState>) => void;
  toggleMergeNode: (nodeId: string) => void;
  executeMerge: () => string | null;

  // Scoring
  updateSliders: (sliders: Partial<PriorityWeights>) => void;
  recalculateAllBranchScores: () => void;

  // Probes
  addProbe: (nodeId: string, probe: Omit<ProbeResult, 'id' | 'timestamp'>) => void;
  updateProbe: (nodeId: string, probeId: string, updates: Partial<ProbeResult>) => void;

  // Versioning
  takeSnapshot: (label: string) => void;
  restoreSnapshot: (snapshotId: string) => void;

  // Chat
  addChatMessage: (role: 'user' | 'assistant', content: string, relatedNodeIds?: string[]) => void;

  // Sidebar
  setSidebarTab: (tab: AppState['sidebarTab']) => void;

  // Persistence
  saveToLocalStorage: () => void;
  loadFromLocalStorage: () => boolean;
}

const STORAGE_KEY = 'branching-plan-explorer-state';

export const useStore = create<AppState>((set, get) => ({
  nodes: {},
  branches: {},
  snapshots: [],
  chatMessages: [],
  mode: 'explore',
  selectedNodeId: null,
  compareState: { branchA: null, branchB: null },
  mergeState: { sourceBranches: [], selectedNodeIds: [], hybridName: '' },
  priorityWeights: DEFAULT_WEIGHTS,
  prioritySliders: { time: 20, risk: 25, reversibility: 15, maintainability: 20, performance: 20 },
  sidebarTab: 'detail',

  initializePlan: (title: string) => {
    const nodeId = nanoid();
    const branchId = nanoid();
    const now = Date.now();

    const rootNode: PlanNode = {
      id: nodeId,
      kind: 'idea',
      title,
      description: 'Root of the plan tree',
      parentId: null,
      childIds: [],
      branchId,
      scores: { ...DEFAULT_SCORES },
      probes: [],
      collapsed: false,
      createdAt: now,
      updatedAt: now,
    };

    const rootBranch: Branch = {
      id: branchId,
      name: 'Main',
      color: nextBranchColor(),
      rootNodeId: nodeId,
      description: 'Primary plan branch',
      aggregateScore: 50,
      createdAt: now,
    };

    set({
      nodes: { [nodeId]: rootNode },
      branches: { [branchId]: rootBranch },
      selectedNodeId: nodeId,
      snapshots: [],
      chatMessages: [],
    });
    get().saveToLocalStorage();
  },

  addNode: (parentId, kind, title, description = '') => {
    const id = nanoid();
    const now = Date.now();
    const parent = get().nodes[parentId];
    if (!parent) return id;

    const node: PlanNode = {
      id,
      kind,
      title,
      description,
      parentId,
      childIds: [],
      branchId: parent.branchId,
      scores: { ...DEFAULT_SCORES },
      probes: [],
      collapsed: false,
      createdAt: now,
      updatedAt: now,
    };

    set(state => ({
      nodes: {
        ...state.nodes,
        [id]: node,
        [parentId]: { ...parent, childIds: [...parent.childIds, id], updatedAt: now },
      },
    }));
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
    return id;
  },

  updateNode: (id, updates) => {
    set(state => {
      const node = state.nodes[id];
      if (!node) return state;
      return {
        nodes: {
          ...state.nodes,
          [id]: { ...node, ...updates, updatedAt: Date.now() },
        },
      };
    });
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
  },

  deleteNode: (id) => {
    const state = get();
    const node = state.nodes[id];
    if (!node || !node.parentId) return; // Can't delete root

    const toDelete = new Set<string>();
    const collect = (nid: string) => {
      toDelete.add(nid);
      state.nodes[nid]?.childIds.forEach(collect);
    };
    collect(id);

    set(s => {
      const newNodes = { ...s.nodes };
      toDelete.forEach(nid => delete newNodes[nid]);

      if (node.parentId && newNodes[node.parentId]) {
        newNodes[node.parentId] = {
          ...newNodes[node.parentId],
          childIds: newNodes[node.parentId].childIds.filter(c => c !== id),
          updatedAt: Date.now(),
        };
      }

      return {
        nodes: newNodes,
        selectedNodeId: s.selectedNodeId && toDelete.has(s.selectedNodeId) ? node.parentId : s.selectedNodeId,
      };
    });
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
  },

  toggleCollapse: (id) => {
    set(state => {
      const node = state.nodes[id];
      if (!node) return state;
      return {
        nodes: {
          ...state.nodes,
          [id]: { ...node, collapsed: !node.collapsed },
        },
      };
    });
  },

  selectNode: (id) => set({ selectedNodeId: id }),

  createBranch: (fromNodeId, name, description = '') => {
    const branchId = nanoid();
    const nodeId = nanoid();
    const now = Date.now();
    const fromNode = get().nodes[fromNodeId];
    if (!fromNode) return branchId;

    const branchRootNode: PlanNode = {
      id: nodeId,
      kind: 'idea',
      title: name,
      description: description || `Branch from: ${fromNode.title}`,
      parentId: fromNodeId,
      childIds: [],
      branchId,
      scores: { ...fromNode.scores },
      probes: [],
      collapsed: false,
      createdAt: now,
      updatedAt: now,
    };

    const branch: Branch = {
      id: branchId,
      name,
      color: nextBranchColor(),
      rootNodeId: nodeId,
      description: description || `Branched from "${fromNode.title}"`,
      aggregateScore: 50,
      createdAt: now,
    };

    set(state => ({
      nodes: {
        ...state.nodes,
        [nodeId]: branchRootNode,
        [fromNodeId]: {
          ...fromNode,
          childIds: [...fromNode.childIds, nodeId],
          updatedAt: now,
        },
      },
      branches: { ...state.branches, [branchId]: branch },
      selectedNodeId: nodeId,
    }));
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
    return branchId;
  },

  getBranchNodes: (branchId) => {
    const state = get();
    return Object.values(state.nodes)
      .filter(n => n.branchId === branchId)
      .map(n => n.id);
  },

  setMode: (mode) => set({ mode }),
  setCompare: (update) => set(state => ({ compareState: { ...state.compareState, ...update } })),
  setMerge: (update) => set(state => ({ mergeState: { ...state.mergeState, ...update } })),

  toggleMergeNode: (nodeId) => {
    set(state => {
      const selected = state.mergeState.selectedNodeIds;
      const isSelected = selected.includes(nodeId);
      return {
        mergeState: {
          ...state.mergeState,
          selectedNodeIds: isSelected
            ? selected.filter(id => id !== nodeId)
            : [...selected, nodeId],
        },
      };
    });
  },

  executeMerge: () => {
    const state = get();
    const { selectedNodeIds, hybridName } = state.mergeState;
    if (selectedNodeIds.length === 0 || !hybridName) return null;

    // Find common ancestor
    const firstNode = state.nodes[selectedNodeIds[0]];
    if (!firstNode) return null;

    // Walk up to find the root
    let ancestorId = firstNode.parentId;
    while (ancestorId) {
      const ancestor = state.nodes[ancestorId];
      if (!ancestor || !ancestor.parentId) break;
      ancestorId = ancestor.parentId;
    }
    if (!ancestorId) ancestorId = firstNode.id;

    const branchId = nanoid();
    const now = Date.now();

    // Create merged branch root
    const mergedRootId = nanoid();
    const mergedRoot: PlanNode = {
      id: mergedRootId,
      kind: 'idea',
      title: hybridName,
      description: `Hybrid merge of ${selectedNodeIds.length} nodes`,
      parentId: ancestorId,
      childIds: [],
      branchId,
      scores: { ...DEFAULT_SCORES },
      probes: [],
      collapsed: false,
      createdAt: now,
      updatedAt: now,
    };

    // Average scores from selected nodes
    const selectedNodes = selectedNodeIds.map(id => state.nodes[id]).filter(Boolean);
    if (selectedNodes.length > 0) {
      const avgScores: ScoreVector = {
        time: Math.round(selectedNodes.reduce((s, n) => s + n.scores.time, 0) / selectedNodes.length),
        risk: Math.round(selectedNodes.reduce((s, n) => s + n.scores.risk, 0) / selectedNodes.length),
        reversibility: Math.round(selectedNodes.reduce((s, n) => s + n.scores.reversibility, 0) / selectedNodes.length),
        maintainability: Math.round(selectedNodes.reduce((s, n) => s + n.scores.maintainability, 0) / selectedNodes.length),
        performance: Math.round(selectedNodes.reduce((s, n) => s + n.scores.performance, 0) / selectedNodes.length),
      };
      mergedRoot.scores = avgScores;
    }

    // Copy selected nodes as children of merged root
    const newNodes: Record<string, PlanNode> = {};
    const childIds: string[] = [];
    for (const srcNode of selectedNodes) {
      const cloneId = nanoid();
      childIds.push(cloneId);
      newNodes[cloneId] = {
        ...srcNode,
        id: cloneId,
        parentId: mergedRootId,
        childIds: [],
        branchId,
        createdAt: now,
        updatedAt: now,
      };
    }
    mergedRoot.childIds = childIds;

    const branch: Branch = {
      id: branchId,
      name: hybridName,
      color: nextBranchColor(),
      rootNodeId: mergedRootId,
      description: `Hybrid from ${selectedNodeIds.length} sources`,
      aggregateScore: 50,
      createdAt: now,
    };

    const ancestor = state.nodes[ancestorId];
    set(s => ({
      nodes: {
        ...s.nodes,
        ...newNodes,
        [mergedRootId]: mergedRoot,
        ...(ancestor ? {
          [ancestorId!]: {
            ...ancestor,
            childIds: [...ancestor.childIds, mergedRootId],
            updatedAt: now,
          },
        } : {}),
      },
      branches: { ...s.branches, [branchId]: branch },
      mergeState: { sourceBranches: [], selectedNodeIds: [], hybridName: '' },
      mode: 'explore' as const,
      selectedNodeId: mergedRootId,
    }));
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
    return branchId;
  },

  updateSliders: (sliders) => {
    set(state => {
      const newSliders = { ...state.prioritySliders, ...sliders };
      return {
        prioritySliders: newSliders,
        priorityWeights: normalizeWeights(newSliders),
      };
    });
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
  },

  recalculateAllBranchScores: () => {
    set(state => {
      const newBranches = { ...state.branches };
      for (const [bid, branch] of Object.entries(newBranches)) {
        const nodeIds = Object.values(state.nodes)
          .filter(n => n.branchId === bid)
          .map(n => n.id);
        newBranches[bid] = {
          ...branch,
          aggregateScore: computeBranchScore(nodeIds, state.nodes, state.priorityWeights),
        };
      }
      return { branches: newBranches };
    });
  },

  addProbe: (nodeId, probe) => {
    const probeResult: ProbeResult = {
      ...probe,
      id: nanoid(),
      timestamp: Date.now(),
    };
    set(state => {
      const node = state.nodes[nodeId];
      if (!node) return state;
      let newScores = node.scores;
      if (probe.scoreImpact && probe.status !== 'pending' && probe.status !== 'running') {
        newScores = applyProbeImpact(node.scores, probe.scoreImpact);
      }
      return {
        nodes: {
          ...state.nodes,
          [nodeId]: {
            ...node,
            scores: newScores,
            probes: [...node.probes, probeResult],
            updatedAt: Date.now(),
          },
        },
      };
    });
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
  },

  updateProbe: (nodeId, probeId, updates) => {
    set(state => {
      const node = state.nodes[nodeId];
      if (!node) return state;
      const probes = node.probes.map(p =>
        p.id === probeId ? { ...p, ...updates } : p
      );
      let newScores = node.scores;
      const updatedProbe = probes.find(p => p.id === probeId);
      if (updatedProbe?.scoreImpact && updatedProbe.status !== 'pending' && updatedProbe.status !== 'running') {
        newScores = applyProbeImpact(node.scores, updatedProbe.scoreImpact);
      }
      return {
        nodes: {
          ...state.nodes,
          [nodeId]: { ...node, probes, scores: newScores, updatedAt: Date.now() },
        },
      };
    });
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
  },

  takeSnapshot: (label) => {
    const state = get();
    const snapshot: Snapshot = {
      id: nanoid(),
      label,
      timestamp: Date.now(),
      nodes: JSON.parse(JSON.stringify(state.nodes)),
      branches: JSON.parse(JSON.stringify(state.branches)),
    };
    set(s => ({ snapshots: [...s.snapshots, snapshot] }));
    get().saveToLocalStorage();
  },

  restoreSnapshot: (snapshotId) => {
    const state = get();
    const snapshot = state.snapshots.find(s => s.id === snapshotId);
    if (!snapshot) return;
    set({
      nodes: JSON.parse(JSON.stringify(snapshot.nodes)),
      branches: JSON.parse(JSON.stringify(snapshot.branches)),
      selectedNodeId: null,
      mode: 'explore',
    });
    get().recalculateAllBranchScores();
    get().saveToLocalStorage();
  },

  addChatMessage: (role, content, relatedNodeIds) => {
    const msg: ChatMessage = {
      id: nanoid(),
      role,
      content,
      timestamp: Date.now(),
      relatedNodeIds,
    };
    set(state => ({ chatMessages: [...state.chatMessages, msg] }));
  },

  setSidebarTab: (tab) => set({ sidebarTab: tab }),

  saveToLocalStorage: () => {
    const state = get();
    const data = {
      nodes: state.nodes,
      branches: state.branches,
      snapshots: state.snapshots,
      prioritySliders: state.prioritySliders,
      priorityWeights: state.priorityWeights,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or unavailable
    }
  },

  loadFromLocalStorage: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data.nodes && Object.keys(data.nodes).length > 0) {
        set({
          nodes: data.nodes,
          branches: data.branches || {},
          snapshots: data.snapshots || [],
          prioritySliders: data.prioritySliders || { time: 20, risk: 25, reversibility: 15, maintainability: 20, performance: 20 },
          priorityWeights: data.priorityWeights || DEFAULT_WEIGHTS,
        });
        return true;
      }
    } catch {
      // Corrupted data
    }
    return false;
  },
}));
