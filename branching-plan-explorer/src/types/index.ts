export type NodeKind = 'idea' | 'step' | 'assumption' | 'risk' | 'probe' | 'decision_gate';

export type ProbeStatus = 'pending' | 'running' | 'passed' | 'failed' | 'inconclusive';

export interface ScoreVector {
  time: number;        // 0-100, lower = faster
  risk: number;        // 0-100, lower = safer
  reversibility: number; // 0-100, higher = more reversible
  maintainability: number; // 0-100, higher = more maintainable
  performance: number;  // 0-100, higher = better performance
}

export interface PriorityWeights {
  time: number;
  risk: number;
  reversibility: number;
  maintainability: number;
  performance: number;
}

export interface ProbeResult {
  id: string;
  description: string;
  status: ProbeStatus;
  outcome?: string;
  scoreImpact?: Partial<ScoreVector>;
  timestamp: number;
}

export interface PlanNode {
  id: string;
  kind: NodeKind;
  title: string;
  description: string;
  parentId: string | null;
  childIds: string[];
  branchId: string;
  scores: ScoreVector;
  probes: ProbeResult[];
  decisionCondition?: string;   // For decision_gate: "If X"
  decisionTrueBranch?: string;  // child branch id for true
  decisionFalseBranch?: string; // child branch id for false
  collapsed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Branch {
  id: string;
  name: string;
  color: string;
  rootNodeId: string;
  description: string;
  aggregateScore: number; // weighted composite
  createdAt: number;
}

export interface Snapshot {
  id: string;
  label: string;
  timestamp: number;
  nodes: Record<string, PlanNode>;
  branches: Record<string, Branch>;
}

export type AppMode = 'explore' | 'commit' | 'compare' | 'merge';

export interface CompareState {
  branchA: string | null;
  branchB: string | null;
}

export interface MergeState {
  sourceBranches: string[];
  selectedNodeIds: string[];
  hybridName: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  relatedNodeIds?: string[];
}
