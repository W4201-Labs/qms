// engine/visibility/resolveAccess.ts
// Pure role/process/line/shared visibility rules (§17). orgId isolation is
// enforced upstream in convex/lib/auth.ts — this layer decides, WITHIN one org,
// whether a subject may see/act on an object. No standard literals.

import type { AccessSubject, AccessObject } from "../types.js";

export type AccessAction = "view" | "edit" | "approve";

export interface AccessDecision {
  allowed: boolean;
  reason: string;
}

function inScope(subject: AccessSubject, object: AccessObject): boolean {
  if (object.shared) return true;
  if (object.processId && subject.processIds.includes(object.processId)) return true;
  if (
    object.lineId &&
    subject.lineId != null &&
    object.lineId === subject.lineId
  ) {
    return true;
  }
  return false;
}

/**
 * Resolve whether `subject` may perform `action` on `object`.
 *  - manager: full access within org (or their line if line-scoped).
 *  - user: view/edit within their process/line scope; may NOT approve own work.
 *  - external: view only, and only published/official artifacts.
 */
export function resolveAccess(
  subject: AccessSubject,
  object: AccessObject,
  action: AccessAction,
): AccessDecision {
  // External: read-only, published-only.
  if (subject.role === "external") {
    if (action !== "view") return { allowed: false, reason: "external_read_only" };
    if (!object.published) return { allowed: false, reason: "external_unpublished" };
    return { allowed: true, reason: "external_published" };
  }

  // Manager: full access; line-scoped manager limited to their line/shared.
  if (subject.role === "manager") {
    if (subject.lineId == null) return { allowed: true, reason: "manager_org_wide" };
    if (object.shared || object.lineId === subject.lineId) {
      return { allowed: true, reason: "manager_line_scope" };
    }
    return { allowed: false, reason: "manager_out_of_line" };
  }

  // User: scoped work; cannot approve own object.
  if (!inScope(subject, object)) {
    return { allowed: false, reason: "out_of_scope" };
  }
  if (action === "approve") {
    if (object.ownerUserId && object.ownerUserId === subject.userId) {
      return { allowed: false, reason: "cannot_approve_own" };
    }
    // Approval authority itself (role gate) is enforced upstream; scope ok here.
    return { allowed: true, reason: "user_in_scope" };
  }
  return { allowed: true, reason: "user_in_scope" };
}
