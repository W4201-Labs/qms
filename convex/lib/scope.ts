// convex/lib/scope.ts
// Applies process/line/role visibility ON TOP OF orgId isolation. The decision
// itself is the pure engine (engine/visibility/resolveAccess) — this file only
// gathers the subject's scope from the DB and filters rows. No business logic
// leaks here; no standard literals anywhere.

import type { Ctx, AuthContext } from "./auth";
import { resolveAccess } from "../../engine/visibility/resolveAccess";
import type { AccessSubject, AccessObject, AccessAction } from "../../engine/types";

/** Build the pure-engine subject from the auth context (loads process scope). */
export async function loadSubject(ctx: Ctx, auth: AuthContext): Promise<AccessSubject> {
  const links = await ctx.db
    .query("userProcesses")
    .withIndex("by_user", (q) => q.eq("orgId", auth.orgId).eq("userId", auth.user._id))
    .collect();
  return {
    role: auth.role,
    userId: auth.user._id,
    lineId: auth.user.lineId ?? null,
    processIds: links.map((l) => l.processId as unknown as string),
  };
}

/** Can this subject perform `action` on this object? Pure decision. */
export function canAccess(
  subject: AccessSubject,
  object: AccessObject,
  action: AccessAction,
): boolean {
  return resolveAccess(subject, object, action).allowed;
}

/**
 * Filter a list of rows to those the subject may view. `toObject` maps a row to
 * the visibility shape the engine understands.
 */
export function filterVisible<T>(
  subject: AccessSubject,
  rows: T[],
  toObject: (row: T) => AccessObject,
): T[] {
  return rows.filter((row) => canAccess(subject, toObject(row), "view"));
}
