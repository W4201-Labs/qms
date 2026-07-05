# Rundown: Agnostic QMS

**Date**: 2026-07-05

## Current State

- Phases 0-2 done and committed (branch `main`).
- Engine gate green: **90 tests pass**, engine typecheck strict-clean.
- Phase 2 = Clerk + Convex + Next.js wiring, tenancy backend (`lib/auth` boundary),
  admin + dashboard UI on real queries. Other nav routes stubbed.
- **Not yet verified end-to-end** — needs user to run `npx convex dev` + `pnpm dev`
  (browser login required; can't run headless).
- Iterations 3-10 pending (standards → documents → controls → cycles → readiness →
  records/forms/CAPA → migration → visibility → E2E).

## Critical Technical Context

- Offline gate = `pnpm test` + `pnpm typecheck`. Full-app typecheck/build need
  `convex/_generated` from `npx convex dev`.
- Engine imports extensionless (vitest / tsc Bundler / Convex esbuild all resolve `.ts`).
- orgId resolved server-side in `convex/lib/auth.ts`, never from client. All tenant
  queries `by_org`.
- Agnosticism grep guard bans standard literals in `engine/` — watch comments.
- User must set Clerk JWT template (claims org_id/org_role/org_slug), enable
  Organizations, and `npx convex env set CLERK_JWT_ISSUER_DOMAIN ...`.
- `.env.local.example` placeholders use `<angle-bracket>` form (no `sk_test_`/`pk_test_`
  prefix) so GitHub push-protection secret scanning does not false-positive.

## Next Steps

1. User runs the app, confirms sign-in → create org → admin loads clean.
2. Build Iteration 3 — `convex/standards.ts`, `convex/import.ts`,
   `convex/applicability.ts` + standards UI (import / tree / applicability).
3. Commit `feat(standards): ...`.

## Branch Status

- Branch: chore/session-logs (off main)
- Status: clean
- Pending changes: `logs/` (session records) — being committed + PR'd
