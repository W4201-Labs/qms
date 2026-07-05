// engine/documents/lifecycle.ts
// Fixed controlled-document lifecycle (§7). The document-control state machine
// is universal, so it is fixed here — but it carries no clause number or
// standard name. Approver roles stay configurable (in convex/org
// settings), not here. Segregation of duties (preparer != approver) enforced.

import type { DocStatus, DocVersionActors } from "../types.js";

/** Allowed forward/back transitions. Keys are `from`, values are valid `to`. */
const TRANSITIONS: Record<DocStatus, DocStatus[]> = {
  draft: ["under_review", "withdrawn"],
  under_review: ["changes_requested", "approved", "withdrawn"],
  changes_requested: ["under_review", "draft", "withdrawn"],
  approved: ["effective", "withdrawn"],
  effective: ["under_revision", "superseded", "obsolete", "withdrawn"],
  under_revision: ["under_review", "superseded", "withdrawn"],
  superseded: ["obsolete", "archived"],
  obsolete: ["archived"],
  withdrawn: ["archived"],
  archived: [],
};

export interface LifecycleContext {
  actors: DocVersionActors;
  /** Whether the version already has an official file attached. */
  hasOfficialFile?: boolean;
}

export interface LifecycleResult {
  ok: boolean;
  nextStatus?: DocStatus;
  violations: string[];
}

export function canTransition(from: DocStatus, to: DocStatus): boolean {
  return (TRANSITIONS[from] ?? []).includes(to);
}

/**
 * Attempt a lifecycle transition. Enforces:
 *  - the transition is in the fixed map,
 *  - approve requires an approver distinct from the preparer,
 *  - effective requires an official file attached,
 *  - effective/superseded/obsolete/archived are terminal-immutable (no edits) —
 *    callers must not mutate the official file; enforced in convex too.
 */
export function transitionDocument(
  from: DocStatus,
  to: DocStatus,
  ctx: LifecycleContext,
): LifecycleResult {
  const violations: string[] = [];

  if (!canTransition(from, to)) {
    return { ok: false, violations: ["transition_not_allowed"] };
  }

  if (to === "approved") {
    const { preparerUserId, approverUserId } = ctx.actors;
    if (!approverUserId) {
      violations.push("approver_required");
    } else if (preparerUserId && preparerUserId === approverUserId) {
      violations.push("preparer_equals_approver");
    }
  }

  if (to === "effective" && !ctx.hasOfficialFile) {
    violations.push("official_file_required");
  }

  if (violations.length > 0) return { ok: false, violations };
  return { ok: true, nextStatus: to, violations: [] };
}

/** Is this a state whose official file/content must be immutable? */
export function isImmutableStatus(status: DocStatus): boolean {
  return (
    status === "effective" ||
    status === "superseded" ||
    status === "obsolete" ||
    status === "withdrawn" ||
    status === "archived"
  );
}
