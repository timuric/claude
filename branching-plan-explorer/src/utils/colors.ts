const BRANCH_COLORS = [
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#10b981', // emerald
  '#ef4444', // red
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#f97316', // orange
  '#ec4899', // pink
  '#14b8a6', // teal
  '#84cc16', // lime
];

let colorIndex = 0;

export function nextBranchColor(): string {
  const color = BRANCH_COLORS[colorIndex % BRANCH_COLORS.length];
  colorIndex++;
  return color;
}

export const NODE_KIND_COLORS: Record<string, string> = {
  idea: '#6366f1',
  step: '#3b82f6',
  assumption: '#f59e0b',
  risk: '#ef4444',
  probe: '#8b5cf6',
  decision_gate: '#06b6d4',
};

export const NODE_KIND_ICONS: Record<string, string> = {
  idea: '💡',
  step: '📋',
  assumption: '🔮',
  risk: '⚠️',
  probe: '🔬',
  decision_gate: '🔀',
};
