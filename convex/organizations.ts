// convex/organizations.ts
// Tenancy: provisions org + user rows from Clerk identity, and manages lines,
// processes, and user↔process scoping. Everything is orgId-scoped via requireAuth.

import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import {
  getIdentity,
  requireAuth,
  requireRole,
  mapClerkRole,
  writeAudit,
} from "./lib/auth";

// Inlined default cycle workflow (mirrors seeds/workflow.default.json). Seeded
// once per org. Generic — no standard literal.
const DEFAULT_WORKFLOW = {
  name: "Default audit cycle",
  isDefault: true,
  states: [
    { key: "open", label: "Open", order: 1 },
    { key: "in_progress", label: "In progress", order: 2 },
    { key: "closed", label: "Closed", order: 3 },
  ],
  transitions: [
    { from: "open", to: "in_progress", allowedRoles: ["manager", "user"], requiresReason: false },
    {
      from: "in_progress",
      to: "closed",
      allowedRoles: ["manager"],
      requiresReason: false,
      blockingControlCriticality: "high" as const,
    },
    { from: "closed", to: "in_progress", allowedRoles: ["manager"], requiresReason: true },
  ],
};

/**
 * Idempotently provision the current Clerk org + user into Convex. Safe to call
 * on every app load. Creates the org row (and seeds its default workflow) the
 * first time an org is seen, and the user row the first time a member signs in.
 */
export const ensureMembership = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentity(ctx);
    if (!identity.org_id) throw new Error("no_active_organization");

    let org = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrg", (q) => q.eq("clerkOrgId", identity.org_id!))
      .unique();

    if (!org) {
      const orgId = await ctx.db.insert("organizations", {
        clerkOrgId: identity.org_id,
        name: identity.name ?? "Organization",
        status: "active",
        settings: {},
      });
      await ctx.db.insert("workflows", { orgId, ...DEFAULT_WORKFLOW });
      org = (await ctx.db.get(orgId))!;
    }

    let user = await ctx.db
      .query("users")
      .withIndex("by_clerkUser", (q) => q.eq("clerkUserId", identity.subject))
      .filter((q) => q.eq(q.field("orgId"), org!._id))
      .unique();

    const role = mapClerkRole(identity.org_role);
    if (!user) {
      await ctx.db.insert("users", {
        orgId: org._id,
        clerkUserId: identity.subject,
        email: identity.email ?? "",
        name: identity.name ?? identity.email ?? "User",
        role,
        status: "active",
      });
    } else if (user.role !== role && user.role !== "external") {
      // Keep our role synced with Clerk unless an admin pinned "external".
      await ctx.db.patch(user._id, { role });
    }

    return { ok: true, orgId: org._id };
  },
});

/** Current signed-in context summary for the UI shell. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const claims = identity as unknown as { org_id?: string; subject: string };
    if (!claims.org_id) return { provisioned: false as const };

    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrg", (q) => q.eq("clerkOrgId", claims.org_id!))
      .unique();
    if (!org) return { provisioned: false as const };

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkUser", (q) => q.eq("clerkUserId", claims.subject))
      .filter((q) => q.eq(q.field("orgId"), org._id))
      .unique();
    if (!user) return { provisioned: false as const };

    return {
      provisioned: true as const,
      orgName: org.name,
      userName: user.name,
      role: user.role,
    };
  },
});

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------
export const listLines = query({
  args: {},
  handler: async (ctx) => {
    const auth = await requireAuth(ctx);
    return await ctx.db
      .query("lines")
      .withIndex("by_org", (q) => q.eq("orgId", auth.orgId))
      .collect();
  },
});

export const createLine = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const auth = await requireAuth(ctx);
    requireRole(auth, "manager");
    const id = await ctx.db.insert("lines", { orgId: auth.orgId, name });
    await writeAudit(ctx, auth, "line.created", "lines", id, { name });
    return id;
  },
});

// ---------------------------------------------------------------------------
// Processes
// ---------------------------------------------------------------------------
export const listProcesses = query({
  args: {},
  handler: async (ctx) => {
    const auth = await requireAuth(ctx);
    return await ctx.db
      .query("processes")
      .withIndex("by_org", (q) => q.eq("orgId", auth.orgId))
      .collect();
  },
});

export const createProcess = mutation({
  args: {
    name: v.string(),
    category: v.optional(v.string()),
    lineId: v.optional(v.id("lines")),
    parentProcessId: v.optional(v.id("processes")),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const auth = await requireAuth(ctx);
    requireRole(auth, "manager");
    const id = await ctx.db.insert("processes", { orgId: auth.orgId, ...args });
    await writeAudit(ctx, auth, "process.created", "processes", id, { name: args.name });
    return id;
  },
});

// ---------------------------------------------------------------------------
// Users & scoping
// ---------------------------------------------------------------------------
export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    const auth = await requireAuth(ctx);
    requireRole(auth, "manager");
    return await ctx.db
      .query("users")
      .withIndex("by_org", (q) => q.eq("orgId", auth.orgId))
      .collect();
  },
});

export const setUserRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("manager"), v.literal("user"), v.literal("external")),
  },
  handler: async (ctx, { userId, role }) => {
    const auth = await requireAuth(ctx);
    requireRole(auth, "manager");
    const target = await ctx.db.get(userId);
    if (!target || target.orgId !== auth.orgId) throw new Error("not_found");
    await ctx.db.patch(userId, { role });
    await writeAudit(ctx, auth, "user.role_changed", "users", userId, { role });
  },
});

export const assignUserProcess = mutation({
  args: { userId: v.id("users"), processId: v.id("processes") },
  handler: async (ctx, { userId, processId }) => {
    const auth = await requireAuth(ctx);
    requireRole(auth, "manager");
    const user = await ctx.db.get(userId);
    const process = await ctx.db.get(processId);
    if (!user || user.orgId !== auth.orgId) throw new Error("user_not_found");
    if (!process || process.orgId !== auth.orgId) throw new Error("process_not_found");

    const existing = await ctx.db
      .query("userProcesses")
      .withIndex("by_user", (q) => q.eq("orgId", auth.orgId).eq("userId", userId))
      .filter((q) => q.eq(q.field("processId"), processId))
      .unique();
    if (existing) return existing._id;

    const id = await ctx.db.insert("userProcesses", { orgId: auth.orgId, userId, processId });
    await writeAudit(ctx, auth, "user.process_assigned", "userProcesses", id, {
      userId,
      processId,
    });
    return id;
  },
});

export const listUserProcesses = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const auth = await requireAuth(ctx);
    requireRole(auth, "manager");
    return await ctx.db
      .query("userProcesses")
      .withIndex("by_user", (q) => q.eq("orgId", auth.orgId).eq("userId", userId))
      .collect();
  },
});
