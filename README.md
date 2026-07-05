# Agnostic QMS

Standard-agnostic Quality Management System engine. **The standard is data, never
code.** An admin imports a standard (ISO 9001, 17025, internal policy…) and the
system works with zero code changes. Full specs live in [`_base/`](./_base).

## Status

| Layer | State | Notes |
|-------|-------|-------|
| `engine/` | ✅ complete | pure agnostic logic + 90 passing tests |
| `convex/schema.ts` | ✅ complete | all generic tables, `by_org` indexes |
| `seeds/` | ✅ complete | default workflow + generic import shape |
| Auth + tenancy wiring | ✅ Phase 2 | Clerk + Convex + Next.js shell, `lib/auth`, `lib/scope` |
| `convex/organizations.ts` | ✅ Phase 2 | org/line/process/user + scoping |
| Admin + dashboard UI | ✅ Phase 2 | real data; other nav routes stubbed |
| standards/documents/controls/cycles/readiness/CAPA | ⬜ next | backend + UI per iteration |
| Playwright E2E | ⬜ pending | after core domains |

## Run it

Needs **your** Clerk + Convex accounts (keys can't be provisioned from CI).

```bash
pnpm install
cp .env.local.example .env.local     # fill the 3 Clerk values

npx convex dev                       # 1st run: logs in, writes the 2 Convex vars,
                                     # generates convex/_generated, deploys schema
# in another terminal:
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-subdomain>.clerk.accounts.dev
pnpm dev                             # http://localhost:3000
```

Clerk dashboard: create the app, **enable Organizations**, and add a "convex" JWT
template whose claims include `org_id`, `org_role`, `org_slug` (auth.ts reads them).

> `pnpm typecheck` covers the pure engine and passes offline. Full-app typecheck
> (`pnpm typecheck:app`) needs `convex/_generated`, produced by `npx convex dev`.

## Layout

```
engine/        pure, standard-agnostic domain logic (NO standard literals, ever)
  controls/    ruleInterpreter, evaluateControl, ruleFunctions (code-rule hatch)
  cycles/      workflow transitions, closureGuards, evaluateCycle
  documents/   fixed lifecycle state machine
  requirements/ tree, applicability, migration diff
  readiness/   coverageStatus, readinessEngine
  visibility/  resolveAccess (role/process/line/shared)
  forms/       validateFormData
  types.ts     single source of domain types
convex/schema.ts  generic tables only (config-as-data)
seeds/         workflow.default.json + standard.shape.md
tests/         Vitest unit tests + the agnosticism guard
```

## Commands

```bash
pnpm install
pnpm test            # 90 unit tests
pnpm typecheck       # tsc --noEmit, strict
pnpm agnostic:check  # release-gate: engine/ has zero standard literals
```

## Non-negotiable invariants (enforced in engine + tests)

- `engine/` contains **no** standard literal — grep-guarded by `tests/agnostic.test.ts`.
- Official documents immutable once effective; preparer ≠ approver.
- Non-/partial-applicability requires justification + approval to count.
- Critical blocking controls prevent cycle close.
- Coverage is **computed** (current + effective + fresh evidence), never a raw count.
