# Session State: Agnostic QMS

**Last Updated**: 2026-07-05 12:58

## Session Objective

Implement `_base/plan.md` — standard-agnostic multi-tenant QMS. Standard is DATA, never
code. Engine-first vertical per domain (engine → tests → schema → convex → UI). Commit
between phases.

## Current State

- [x] Phase 0 — scaffold (pnpm + TS + Vitest) — commit `e65acb9`
- [x] Phase 1 — pure engine + 90 tests + agnosticism grep guard — commit `81ce192`
- [x] Phase 1 — generic Convex schema (24 tables, all `by_org`) — commit `1ff93dc`
- [x] Phase 1 — seeds (default workflow + generic import shape) — commit `ea340f5`
- [x] Phase 2 — Clerk + Convex + Next.js wiring, `lib/auth` (tenant boundary),
      `lib/scope`, `organizations.ts`, admin + dashboard UI — commit `5e73abf`
- [ ] **User validation pending**: run `npx convex dev` + `pnpm dev`, confirm
      sign-in → create org → admin loads clean. NOT verified end-to-end (needs
      user's browser login; can't run headless).
- [ ] Iteration 3 — standards import + requirement tree + applicability (NEXT)
- [ ] Iterations 4-10 — documents, controls, cycles, readiness, records/forms/CAPA,
      migration, visibility pass, Playwright E2E

## Critical Technical Context

- **Verification gate (offline)**: `pnpm test` (90 pass) + `pnpm typecheck` (engine,
  strict) must stay green. Full-app typecheck/build need `convex/_generated` (only
  produced by user running `npx convex dev`).
- **Engine imports extensionless** — triple-compat vitest / tsc Bundler / Convex
  esbuild. Do NOT add `.ts`/`.js` to engine internal imports.
- **orgId never trusted from client** — resolved server-side in `convex/lib/auth.ts`
  from Clerk JWT claims `org_id`/`org_role`. Every tenant query goes through
  `requireAuth` and filters `by_org`.
- **Agnosticism guard** (`tests/agnostic.test.ts`) greps `engine/` for standard
  literals (ISO/IEC/9001/17025/… + quoted clause numbers). Keep engine comments clean
  — already tripped 3× on stray "ISO" in comments.
- **User env setup**: `.env.local` (3 Clerk vars, gitignored). Must ALSO run
  `npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<sub>.clerk.accounts.dev`.
  Clerk: enable Organizations + "convex" JWT template with claims org_id/org_role/org_slug.

## Next Steps

1. Wait for user green light on running app (or user says proceed regardless).
2. Iteration 3: `convex/standards.ts` (packs + requirements tree + equivalences CRUD),
   `convex/import.ts` (generic `{standard, requirements[]}` importer, uses engine
   `buildTree`), `convex/applicability.ts` (decisions + justification/approval/review +
   audit, uses engine `resolveApplicability`), standards UI (import / tree / applicability
   editor). DoD: import a standard with zero code; a second different standard works in
   same tenant; no standard literals in engine.
3. Commit `feat(standards): ...` after Iteration 3.
