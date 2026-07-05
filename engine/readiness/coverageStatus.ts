// engine/readiness/coverageStatus.ts
// Per-requirement coverage status (§14). Computed, never a raw count of linked
// documents. A requirement is `covered` only when mapped elements are current
// (effective where required) and backed by non-stale evidence when recurrence
// is expected. Pure and standard-agnostic.

import type { CoverageInput, CoverageStatus, DocLinkType } from "../types.js";

const FULL_COVER: DocLinkType[] = ["covers", "replaces", "justifies_na"];
const PARTIAL_COVER: DocLinkType[] = ["partially_covers", "supports"];

function hasEffective(link: { linkType: DocLinkType; isEffective: boolean }): boolean {
  return link.isEffective;
}

export function coverageStatus(input: CoverageInput): CoverageStatus {
  if (!input.applicable) return "not_applicable";

  const now = input.now ?? Date.now();

  // Overdue actions dominate — a requirement blocked by overdue CAPA is not ready.
  if ((input.overdueActionCount ?? 0) > 0) return "blocked_by_overdue_action";

  const fullLinks = input.docLinks.filter((l) => FULL_COVER.includes(l.linkType));
  const partialLinks = input.docLinks.filter((l) => PARTIAL_COVER.includes(l.linkType));

  const hasEffectiveFull = fullLinks.some(hasEffective);
  const hasAnyFull = fullLinks.length > 0;
  const hasPartial = partialLinks.length > 0;

  if (!hasAnyFull && !hasPartial) return "uncovered";

  // A full link exists but no effective version yet => needs review.
  if (hasAnyFull && !hasEffectiveFull) return "needs_review";

  // Evidence checks (only when recurrence expected).
  if (input.recurrenceExpected) {
    const usable = input.evidence.filter(
      (e) => e.status === "accepted" || e.status === "submitted",
    );
    if (usable.length === 0) return "stale_evidence";
    const allExpired = usable.every(
      (e) => e.retentionUntil !== undefined && e.retentionUntil < now,
    );
    if (allExpired) return "stale_evidence";
  }

  if (hasEffectiveFull) return "covered";
  if (hasPartial) return "partially_covered";
  return "uncovered";
}
