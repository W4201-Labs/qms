// engine/requirements/applicability.ts
// Resolve requirement applicability per scope (§6.2). Applicability is a
// first-class decision distinct from coverage. The most specific matching scope
// wins (process > line > org). Only "applicable" (or selected_scope matching)
// counts toward coverage/readiness. Pure and standard-agnostic.

import type {
  ApplicabilityRecord,
  ApplicabilityDecision,
  ResolveScope,
} from "../types.js";

export interface ResolvedApplicability {
  decision: ApplicabilityDecision;
  /** Does this requirement count toward coverage in this scope? */
  counts: boolean;
  /** The record that decided it, if any (else org default = applicable). */
  source?: ApplicabilityRecord;
  /** Non-applicable/partial decisions missing required justification/approval. */
  incomplete: boolean;
}

const SPECIFICITY = { process: 3, line: 2, org: 1 } as const;

/** A non-"applicable" decision needs justification + approver + date + review. */
export function isDecisionComplete(rec: ApplicabilityRecord): boolean {
  if (rec.decision === "applicable") return true;
  return Boolean(
    rec.justification &&
      rec.justification.trim() !== "" &&
      rec.approvedByUserId &&
      rec.decidedAt &&
      rec.reviewDate,
  );
}

function matchesScope(rec: ApplicabilityRecord, scope: ResolveScope): boolean {
  switch (rec.scopeKind) {
    case "org":
      return true;
    case "line":
      return rec.scopeId != null && rec.scopeId === scope.lineId;
    case "process":
      return rec.scopeId != null && rec.scopeId === scope.processId;
    default:
      return false;
  }
}

/**
 * Resolve the effective applicability of one requirement in a scope, given all
 * its applicability records. Absent any record, the default is "applicable"
 * (a requirement applies until a justified decision says otherwise).
 */
export function resolveApplicability(
  requirementId: string,
  records: ApplicabilityRecord[],
  scope: ResolveScope,
): ResolvedApplicability {
  const candidates = records
    .filter((r) => r.requirementId === requirementId && matchesScope(r, scope))
    .sort((a, b) => SPECIFICITY[b.scopeKind] - SPECIFICITY[a.scopeKind]);

  const chosen = candidates[0];
  if (!chosen) {
    return { decision: "applicable", counts: true, incomplete: false };
  }

  const complete = isDecisionComplete(chosen);
  const counts =
    chosen.decision === "applicable" ||
    chosen.decision === "selected_scope" ||
    chosen.decision === "partial";

  return {
    decision: chosen.decision,
    counts: counts && complete,
    source: chosen,
    incomplete: !complete,
  };
}
