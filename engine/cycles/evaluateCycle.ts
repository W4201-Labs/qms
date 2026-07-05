// engine/cycles/evaluateCycle.ts
// Aggregate all control evaluations in a cycle into a compliance summary (§8).
// "Compliance = evaluate all controls" — no standard-specific function.

import type { ControlEvaluationSummary, EvalResult } from "../types.js";

export interface CycleSummary {
  counts: Record<EvalResult, number>;
  total: number;
  /** Worst outcome across all controls (blocker > warning > pending > pass). */
  overall: EvalResult;
}

const SEVERITY: Record<EvalResult, number> = {
  blocker: 4,
  warning: 3,
  pending: 2,
  pass: 1,
  not_applicable: 0,
};

export function evaluateCycle(evaluations: ControlEvaluationSummary[]): CycleSummary {
  const counts: Record<EvalResult, number> = {
    pass: 0,
    warning: 0,
    blocker: 0,
    not_applicable: 0,
    pending: 0,
  };

  let overall: EvalResult = "not_applicable";
  for (const ev of evaluations) {
    counts[ev.result] += 1;
    if (SEVERITY[ev.result] > SEVERITY[overall]) overall = ev.result;
  }

  return { counts, total: evaluations.length, overall };
}
