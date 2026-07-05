// convex/lib/auth.ts
// The tenant boundary. Every query/mutation resolves { orgId, user, role } HERE
// from the Clerk-verified identity — the client never supplies orgId. If any of
// the checks fail, we throw and the caller gets nothing. This is the single
// enforcement point for hard multi-tenant isolation.

import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

export type Ctx = QueryCtx | MutationCtx;
export type Role = "manager" | "user" | "external";

export interface AuthContext {
  orgId: Id<"organizations">;
  clerkOrgId: string;
  org: Doc<"organizations">;
  user: Doc<"users">;
  role: Role;
}

/**
 * Clerk custom claims we expect on the JWT ("convex" template). Add these in
 * Clerk dashboard -> JWT Templates -> convex:
 *   { "org_id": "{{org.id}}", "org_role": "{{org.role}}",
 *     "org_slug": "{{org.slug}}" }
 */
interface IdentityClaims {
  subject: string; // Clerk user id
  email?: string;
  name?: string;
  org_id?: string;
  org_role?: string;
}

export async function getIdentity(ctx: Ctx): Promise<IdentityClaims> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("not_authenticated");
  return identity as unknown as IdentityClaims;
}

/** Map a Clerk org role string to our three-tier role. */
export function mapClerkRole(clerkRole: string | undefined): Role {
  if (!clerkRole) return "user";
  if (clerkRole.includes("admin")) return "manager";
  if (clerkRole.includes("external") || clerkRole.includes("guest")) return "external";
  return "user";
}

/**
 * Resolve the full auth context. Throws if not signed in, no active org, or the
 * org/user rows have not been provisioned yet (call organizations.ensureMembership
 * once on app load to create them).
 */
export async function requireAuth(ctx: Ctx): Promise<AuthContext> {
  const identity = await getIdentity(ctx);
  if (!identity.org_id) throw new Error("no_active_organization");

  const org = await ctx.db
    .query("organizations")
    .withIndex("by_clerkOrg", (q) => q.eq("clerkOrgId", identity.org_id!))
    .unique();
  if (!org) throw new Error("org_not_provisioned");

  const user = await ctx.db
    .query("users")
    .withIndex("by_clerkUser", (q) => q.eq("clerkUserId", identity.subject))
    .filter((q) => q.eq(q.field("orgId"), org._id))
    .unique();
  if (!user) throw new Error("user_not_provisioned");

  return {
    orgId: org._id,
    clerkOrgId: org.clerkOrgId,
    org,
    user,
    role: user.role,
  };
}

/** Require one of the given roles, else throw. */
export function requireRole(auth: AuthContext, ...roles: Role[]): void {
  if (!roles.includes(auth.role)) throw new Error("forbidden_role");
}

/** Write an append-only audit entry. Never updated or deleted afterwards. */
export async function writeAudit(
  ctx: MutationCtx,
  auth: AuthContext,
  action: string,
  entityKind: string,
  entityId: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await ctx.db.insert("auditTrail", {
    orgId: auth.orgId,
    actorUserId: auth.user._id,
    action,
    entityKind,
    entityId,
    ...(metadata !== undefined ? { metadata } : {}),
    createdAt: Date.now(),
  });
}
