// engine/readiness/readinessEngine.ts
// Scope readiness (§14). Aggregates per-requirement coverage statuses over a
// scope into a three-level readiness result (pass/warning/blocker) plus
// not_applicable. Generalises cycle "closure" into a reusable readiness signal.
// Pure and standard-agnostic.

import type {
  CoverageStatus,
  ReadinessLevel,
  ReadinessSummary,
} from "../types.js";

const EMPTY_COUNTS = (): Record<CoverageStatus, number> => ({
  covered: 0,
  partially_covered: 0,
  uncovered: 0,
  not_applicable: 0,
  needs_review: 0,
  stale_evidence: 0,
  blocked_by_overdue_action: 0,
});

/** Statuses that make a scope a hard blocker. */
const BLOCKER_STATUSES: CoverageStatus[] = ["blocked_by_overdue_action"];
/** Statuses that degrade a scope to warning (not ready, but not blocking). */
const WARNING_STATUSES: CoverageStatus[] = [
  "uncovered",
  "partially_covered",
  "needs_review",
  "stale_evidence",
];

export function computeReadiness(statuses: CoverageStatus[]): ReadinessSummary {
  const counts = EMPTY_COUNTS();
  for (const s of statuses) counts[s] += 1;

  const total = statuses.length;
  const applicableTotal = total - counts.not_applicable;

  let level: ReadinessLevel;
  if (applicableTotal === 0) {
    level = "not_applicable";
  } else if (BLOCKER_STATUSES.some((s) => counts[s] > 0)) {
    level = "blocker";
  } else if (WARNING_STATUSES.some((s) => counts[s] > 0)) {
    level = "warning";
  } else {
    level = "pass";
  }

  return { level, counts, total, applicableTotal };
}
