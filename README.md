# Agnostic QMS

Standard-agnostic Quality Management System engine. **The standard is data, never
code.** An admin imports a standard (ISO 9001, 17025, internal policy…) and the
system works with zero code changes. Full specs live in [`_base/`](./_base).

## Status

**Phase 1 — Foundation + pure engine: DONE.** The engine is the piece that makes
the product agnostic; it is framework-free, fully unit-tested, and needs no
external services.

| Layer | State | Notes |
|-------|-------|-------|
| `engine/` | ✅ complete | pure agnostic logic + 90 passing tests |
| `convex/schema.ts` | ✅ complete | all generic tables, `by_org` indexes |
| `seeds/` | ✅ complete | default workflow + generic import shape |
| `convex/*` functions | ⬜ pending | needs a Convex deployment (your account) |
| `src/` Next.js UI | ⬜ pending | needs Convex + Clerk keys (your accounts) |
| Playwright E2E | ⬜ pending | after UI |

The Convex backend functions and the Next.js UI require **your** Convex and Clerk
accounts (API keys / deployments). They are the next phases and cannot be
provisioned from this environment.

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
