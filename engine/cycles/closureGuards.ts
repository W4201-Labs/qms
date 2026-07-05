// engine/cycles/closureGuards.ts
// Blocking-control checks for a transition (§16). A cycle transition (typically
// close) is blocked when a control that `blocksClosure` fails at or above the
// transition's `blockingControlCriticality` threshold. Pure and data-driven.

import type {
  ControlEvaluationSummary,
  Criticality,
  WorkflowTransition,
} from "../types.js";

const CRITICALITY_RANK: Record<Criticality, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export interface ClosureCheck {
  blocked: boolean;
  /** Control codes that block the transition. */
  blockers: string[];
  /** Codes still pending (not failing, but not resolved) — advisory. */
  pending: string[];
}

/**
 * Decide whether `transition` may proceed given the current control evaluations.
 * If the transition sets no `blockingControlCriticality`, nothing blocks.
 */
export function checkClosure(
  transition: Pick<WorkflowTransition, "blockingControlCriticality">,
  evaluations: ControlEvaluationSummary[],
): ClosureCheck {
  const blockers: string[] = [];
  const pending: string[] = [];

  const threshold = transition.blockingControlCriticality;
  const thresholdRank = threshold ? CRITICALITY_RANK[threshold] : undefined;

  for (const ev of evaluations) {
    if (ev.result === "pending") {
      pending.push(ev.controlCode);
    }
    if (!ev.blocksClosure) continue;
    if (thresholdRank === undefined) continue;
    if (CRITICALITY_RANK[ev.criticality] < thresholdRank) continue;

    // A blocking control at/above threshold must not be failing or unresolved.
    if (ev.result === "blocker" || ev.result === "warning" || ev.result === "pending") {
      blockers.push(ev.controlCode);
    }
  }

  return { blocked: blockers.length > 0, blockers, pending };
}
