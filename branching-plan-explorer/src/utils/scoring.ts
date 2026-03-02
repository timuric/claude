import type { ScoreVector, PriorityWeights, PlanNode } from '../types';

export const DEFAULT_WEIGHTS: PriorityWeights = {
  time: 0.2,
  risk: 0.25,
  reversibility: 0.15,
  maintainability: 0.2,
  performance: 0.2,
};

export const DEFAULT_SCORES: ScoreVector = {
  time: 50,
  risk: 50,
  reversibility: 50,
  maintainability: 50,
  performance: 50,
};

/**
 * Compute weighted composite score for a single node.
 * Formula: sum(weight_i * normalized_score_i) where:
 *   - time & risk are inverted (lower raw = better)
 *   - reversibility, maintainability, performance are direct (higher = better)
 */
export function computeNodeScore(scores: ScoreVector, weights: PriorityWeights): number {
  const total =
    weights.time * (100 - scores.time) +
    weights.risk * (100 - scores.risk) +
    weights.reversibility * scores.reversibility +
    weights.maintainability * scores.maintainability +
    weights.performance * scores.performance;

  const weightSum =
    weights.time + weights.risk + weights.reversibility +
    weights.maintainability + weights.performance;

  return weightSum > 0 ? Math.round(total / weightSum) : 50;
}

/**
 * Aggregate branch score: average of all node scores in the branch path.
 */
export function computeBranchScore(
  branchNodeIds: string[],
  nodes: Record<string, PlanNode>,
  weights: PriorityWeights
): number {
  if (branchNodeIds.length === 0) return 0;

  const scores = branchNodeIds
    .map(id => nodes[id])
    .filter(Boolean)
    .map(n => computeNodeScore(n.scores, weights));

  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/**
 * Apply probe result impact to a node's scores.
 */
export function applyProbeImpact(
  currentScores: ScoreVector,
  impact: Partial<ScoreVector>
): ScoreVector {
  return {
    time: clamp(currentScores.time + (impact.time ?? 0)),
    risk: clamp(currentScores.risk + (impact.risk ?? 0)),
    reversibility: clamp(currentScores.reversibility + (impact.reversibility ?? 0)),
    maintainability: clamp(currentScores.maintainability + (impact.maintainability ?? 0)),
    performance: clamp(currentScores.performance + (impact.performance ?? 0)),
  };
}

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Normalize priority slider values (0-100 each) to weights summing to 1.
 */
export function normalizeWeights(sliders: PriorityWeights): PriorityWeights {
  const sum = sliders.time + sliders.risk + sliders.reversibility +
    sliders.maintainability + sliders.performance;
  if (sum === 0) return DEFAULT_WEIGHTS;
  return {
    time: sliders.time / sum,
    risk: sliders.risk / sum,
    reversibility: sliders.reversibility / sum,
    maintainability: sliders.maintainability / sum,
    performance: sliders.performance / sum,
  };
}
