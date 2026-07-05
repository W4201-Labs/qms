# Agnostic QMS — Code Layout

Folder/module structure for the MVP. Hard boundary: **`engine` knows nothing about any standard**; standards enter as data. A future `adapter` is the only place business/operational data may be touched (deferred).

## Top-level

```
sistema_gestion/
├─ convex/                    # Convex backend (DB, functions, storage)
├─ src/                       # Next.js app (UI + server glue)
├─ engine/                    # pure, standard-agnostic domain logic (framework-free)
├─ seeds/                     # generic import shapes + default workflow (NO ISO prose)
├─ docs/                      # qm-spec.md, qm-schema.md, qm-code.md, qm-grill.md, qm-handoff.md
└─ tests/
```

## engine/ — pure logic, no framework, no standard

Framework-free TypeScript. Pure functions, unit-tested in isolation. Takes plain data in, returns plain data out. **This is what makes the product agnostic.**

```
engine/
├─ controls/
│   ├─ evaluateControl.ts     # given control def + evaluation inputs -> pass/fail/na/pending
│   ├─ ruleInterpreter.ts     # data-rule DSL: all/any/eq/gte/lte/exists/empty...
│   └─ ruleFunctions/         # code-rule escape hatch, registered by name
│       └─ index.ts           # name -> fn registry (starts near-empty)
├─ cycles/
│   ├─ evaluateCycle.ts       # evaluate all controls in a cycle -> compliance summary
│   ├─ closureGuards.ts       # blocking-control checks for a transition
│   └─ workflow.ts            # apply a transition against a workflow config
├─ readiness/
│   ├─ coverageStatus.ts      # per-requirement: covered/partial/uncovered/stale/blocked/na
│   └─ readinessEngine.ts     # scope readiness; rule result = pass/warning/blocker/na
├─ documents/
│   └─ lifecycle.ts           # fixed draft->review->approved->effective->...->archived
├─ requirements/
│   ├─ tree.ts                # nested-tree helpers, section rollups
│   ├─ applicability.ts       # resolve applicable/na/partial per scope
│   └─ migration.ts           # diff two standard-pack versions -> suggested mappings
├─ visibility/
│   └─ resolveAccess.ts       # pure role/process/line/shared visibility rules
├─ forms/
│   └─ validateFormData.ts    # validate form values against a builder schema
└─ types.ts                   # shared domain types (Control, Rule, Workflow, ...)
```

Rules of `engine/`:
- No Convex imports. No React. No Clerk. No `fetch`.
- No reference to ISO / clause numbers / format codes. Ever.
- Deterministic and unit-testable. If it needs data, it receives it as an argument.
- Return explicit result objects for normal business outcomes; do not throw for expected domain states.

## convex/ — backend, storage, API

Thin layer: auth + tenant scoping + persistence, delegating decisions to `engine/`.

```
convex/
├─ schema.ts                  # ONLY generic tables (see qm-schema.md); no literals
├─ lib/
│   ├─ auth.ts                # Clerk identity -> { orgId, user, role }; enforce tenant
│   └─ scope.ts               # apply process/line/role visibility to queries
├─ organizations.ts           # org + line + process + user + userProcess mutations/queries
├─ standards.ts               # standardPacks (versioned) + requirements + equivalences CRUD
├─ import.ts                  # generic standard-pack/requirement import (accepts seed shape)
├─ migration.ts               # standard-pack version migration (calls engine/requirements)
├─ applicability.ts           # requirementApplicability decisions (justify/approve/review)
├─ documents.ts               # documents + versions + typed links; candidate->official flow
├─ controls.ts                # control definitions + controlRequirements
├─ cycles.ts                  # auditCycles, workflows, transitions (calls engine)
├─ evaluations.ts             # controlEvaluations; runs engine/controls
├─ readiness.ts               # coverage + readiness queries (calls engine/readiness)
├─ records.ts                 # records (distinct from evidence)
├─ evidence.ts                # evidence + file storage upload/download
├─ forms.ts                   # form defs + formRecords + finalize (snapshot)
├─ findings.ts                # findings + actions + verification (CAPA)
├─ snapshots.ts               # frozen JSON writes (cycle close, form finalize)
├─ audit.ts                   # append-only auditTrail writes + queries
└─ notifications.ts           # in-app notifications (email deferred)
```

Rules of `convex/`:
- Every function resolves `{ orgId }` from Clerk via `lib/auth.ts` and filters by it. Never trust client `orgId`.
- Business decisions (does this control pass? can this cycle close? is this transition valid?) call `engine/`, not inline logic.
- No standard-specific branching.
- State-changing mutations write audit trail entries.
- Audit trail, snapshots, and effective official document versions are not updated or deleted through normal mutations.

## src/ — Next.js app

```
src/
├─ app/
│   ├─ (auth)/                # Clerk sign-in/up, org switcher
│   └─ (app)/
│       ├─ dashboard/         # executive dashboard: readiness, coverage, overdue, findings
│       ├─ standards/         # browse/import packs, requirement tree, applicability
│       ├─ coverage/          # standard coverage matrix (clause -> mapped elements/status)
│       ├─ documents/         # controlled docs, versions, candidate/approval workflow
│       ├─ processes/         # process workspace (docs/records/evidence/findings/actions)
│       ├─ controls/          # control definitions + rule builder UI
│       ├─ cycles/            # audit cycles, evaluate, close
│       ├─ forms/             # form-builder + fill forms
│       ├─ findings/          # CAPA
│       ├─ actions/           # action center (all pending work)
│       └─ admin/             # org/line/process/users/workflow/doc-type config
├─ components/
│   ├─ rule-builder/          # data-rule editor (field/op/value, all/any)
│   ├─ form-builder/          # native form field designer
│   └─ form-render/           # generic renderer for builder schemas + plugin registry
├─ server/                    # server actions / route handlers -> convex
└─ lib/                       # clerk helpers, formatting, client types
```

## seeds/ — generic, copyright-safe

```
seeds/
├─ workflow.default.json      # default cycle workflow (open -> in_progress -> closed + reopen)
└─ standard.shape.md          # the generic import shape (below)
```

Generic import shape (no ISO prose, any standard fits):
```json
{
  "standard": { "name": "...", "version": "...", "issuingBody": "..." },
  "requirements": [
    { "number": "7", "title": "...", "parentNumber": null, "order": 1 },
    { "number": "7.5", "title": "...", "parentNumber": "7", "order": 1 },
    { "number": "7.5.1", "title": "...", "parentNumber": "7.5", "order": 1 }
  ]
}
```
Full clause `text` is entered by the licensed org in-app, never shipped. Demo seeds remain copyright-safe.

## Deferred (do not create yet)

```
adapter/                      # operational-data boundary (calculated/external modes)
convex/email.ts               # Resend integration
convex/risks.ts               # risks/objectives/indicators (ISO 6.1)
convex/managementReview.ts    # native ISO 9.3 workflow
convex/audits.ts              # full audit program/checklist module
```
Named so the boundary stays visible, but not built in the MVP.

## Build order (MVP)

1. `convex/schema.ts` + `lib/auth.ts` + Clerk org wiring.
2. `organizations.ts` (org/line/process/user scaffolding).
3. `standards.ts` + `import.ts` + requirement tree UI + `applicability.ts`.
4. `documents.ts` + lifecycle + candidate/official flow + typed links.
5. `engine/controls` + `controls.ts` + rule-builder UI.
6. `cycles.ts` + `engine/cycles` + evaluation + closure guards + snapshots.
7. `engine/readiness` + `readiness.ts` + coverage matrix + dashboard.
8. `records`, `evidence`, `forms`, `findings`, `audit`, `notifications`, action center.
9. `migration.ts` (limited standard-pack version diffing + pinned historical mappings; no full wizard).
10. Visibility/role scoping pass across all queries.

## Release gate

- `engine/` and `convex/schema.ts` have no standard literals or standard-specific branching.
- Two structurally different standard packs run end-to-end with zero code changes.
- Every table is tenant-scoped and every query filters by resolved `orgId`.
- External users see only published effective documents/evidence and closed cycles.
- Critical blocking controls prevent cycle close.
- Effective official documents, closed-cycle snapshots, finalized-form snapshots, and audit trail are immutable.
