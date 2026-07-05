# Standard-Agnostic QMS Blueprint

High-level product blueprint for a standard-agnostic, multi-tenant Quality Management System. This is the narrative "why/what" companion to the concrete artifacts:
- `qm-spec.md` — full specification.
- `qm-schema.md` — Convex data model.
- `qm-code.md` — module layout + build order.
- `final_plan.md`, `final_target.md`, `final_workflow.md` — consolidated MVP plan, acceptance targets, and build workflow.

Where this doc and the concrete artifacts differ, the concrete artifacts win.

## Purpose

A process-centered QMS that can support multiple clause-based standards, internal policies, accreditation checklists, and customer requirements at the same time, without hardcoding any of them. Standards, clauses, controls, forms, workflows, and rules are **data loaded at runtime**, never code. When a standard is published or revised, an administrator imports it through the app with zero code changes.

Core test of the design: **if the engine needs a specific standard to be built, it is not agnostic.** No standard is a build input.

## Product positioning

Not a document repository with compliance fields bolted on. A **process-centered QMS** where documents, records, controls, evidence, audits, findings, and corrective actions are governed around how an organization actually operates.

Core product promise:
- Define the organization's processes (and optional lines/sites).
- Import one or more standard packs.
- Decide which requirements apply (applicability).
- Map requirements to processes, controls, documents, records, and evidence.
- Control document versions through a full lifecycle.
- Preserve objective evidence and immutable audit trails.
- Show real-time readiness, gaps, overdue actions, and requirement coverage.

## Guiding decisions (locked)

- Clause-based standards first; broad enough for ISO-style standards, internal policies, accreditation checklists, and customer requirements.
- One tenant can use multiple standards simultaneously.
- Process-centered operating model, not document-centered.
- Requirements enter through **versioned standard packs** (numbers/titles/structure only — clause prose is copyrighted and entered by the licensed org).
- Multi-tenant from the start.
- A tenant may manage multiple lines / sites / business units / laboratories / departments (optional mid-level).
- Editable document sources may live in an external editor (link only); official controlled files live inside the QMS as approved immutable versions.
- Config-as-data throughout: no standard-specific literals in code.

## Technical stack

- **Next.js + TypeScript** — routes, server-side composition, interactive workspaces.
- **Convex** — backend functions, database, file storage, real-time.
- **Clerk** — multi-tenant identity: organizations, invites, roles.
- **Convex storage** — candidate versions, approved PDFs, evidence, snapshots.
- In-app notifications now; email (Resend or equivalent) deferred.
- Vitest for engine/domain rules; Playwright for critical workflows.

A pure, framework-free **`engine/`** holds all standard-agnostic domain logic (rules, controls, readiness, lifecycle, visibility). It never imports Convex, React, Clerk, or references any standard. Standard-specific behavior enters only as data. See `qm-code.md`.

## Tenancy & hierarchy

Multi-tenant SaaS. Hard isolation — every tenant-owned row carries `orgId`.

```
Organization (tenant)          mirrors a Clerk organization
  └─ Line / Unit  (OPTIONAL)   groups processes; scopes a line-manager
       └─ Process              business process; content lives here
            └─ documents, controls, forms, audit cycles, records, evidence
```

Small orgs skip the Line level — content sits directly under the org. The system supports both **global** and **local** elements: a corporate procedure may apply everywhere; a local work instruction may apply to one line/process only (shared/global flag + per-scope applicability).

## Standard packs

A **standard pack** is a versioned, structured representation of a standard or standard-like framework.

Structure: identifier, name, version/year, issuing body, clause hierarchy (nested requirement tree), requirement title (+ optional prose entered by the licensed org), requirement type, cross-standard equivalence links, status.

**Requirement types** (configurable, for coverage reasoning): governance, leadership, planning, support, operation, performance evaluation, improvement, risk, competence, documented information, customer/interested-party, technical, legal/regulatory.

**Versioning & migration:** when a standard changes, historical mappings are never overwritten — existing mappings stay pinned to the old pack version. The MVP includes limited pack-version diffing and pinning of existing mappings; the full migration wizard/assistant UI is deferred. Audit history shows which pack version was in force at any time. This is the concrete mechanism behind "the standard updates later, zero code change."

## Process-centered operating model

A **process** is the main organizing unit: name/code, purpose, scope, owner, line(s), inputs/outputs, controls, documents, records, evidence, related requirements, findings, and improvement actions.

The process map supports strategic / core / support / evaluation processes, parent-child hierarchy, and process interactions. Domain-specific operational flows (if ever needed) plug into the process model through the deferred adapter — they never become the core model.

## Requirement applicability & coverage

**Applicability** is a first-class decision, distinct from coverage. Per org / line / process, a requirement can be: applicable, not applicable, partial, applicable-to-selected-scope, or replaced by an equivalent. Any non-/partial decision requires justification, approver, date, scope, and review date, and writes an audit entry. Only *applicable* requirements count toward coverage.

**Coverage** links a requirement to QMS elements (process, control, document, record, evidence, finding, CAPA…) with typed relationships: covers, partially covers, supports, evidences, verifies, monitors, replaces, justifies-N/A.

**Coverage status** is computed, never a raw count: covered / partially covered / uncovered / not applicable / needs review / stale evidence / blocked by overdue action. A requirement is *covered* only when mapped elements are current, approved/effective where required, and backed by recent evidence when recurrence is expected.

## Controlled documents

Documents have a configurable **type** (manual, policy, procedure, work instruction, form, template, plan, report, protocol, checklist, matrix, external document, record format).

**Editable source vs controlled file:** the editable source lives outside the app as a link (external editor); the app does not embed an editor. Flow: edit externally → upload a **candidate version** → review (approve / reject / request changes) → authorized approver approves → attach the **official approved file (PDF)** → app marks it the controlled version, immutable once effective.

**Lifecycle** (transitions fixed, approver roles configurable):
```
draft → under review → (changes requested) → approved → effective
      → under revision → superseded → obsolete → withdrawn → archived
```
Each version tracks preparer, reviewer, approver, effective/withdrawal dates, file, change summary. Preparer ≠ approver.

## Controls (the agnostic heart)

A **control** = one verifiable thing you must prove to be compliant. Rich, rule-bearing: code, name, phase, criticality, blocksClosure, allows-N/A, allows-justification, compliance mode, evaluation rule, related document/form, related requirements, process scope.

**Definition vs evaluation:** the control definition lives permanently in the QMS and is reused across cycles; each audit cycle stores a per-control evaluation snapshot (result, evidence, who, when). Compliance = evaluate all controls.

**Compliance modes** — built now: manual_file, manual_status, native_form, justified_not_applicable. Reserved (need the deferred adapter): calculated, external.

**Rules** — data-first with a code escape hatch. Simple rules are built in an admin UI (field/operator/value, all/any) and stored as JSON, editable without deploy. Rare complex rules point at a registered function by name.

## Coverage & readiness engine

Generalizes "closure" into a readiness engine evaluating whether a **scope** (process, line, standard pack, audit cycle) is ready/compliant. Rule results have three levels: **pass / warning / blocker** (plus not-applicable) — a missing final file may be a warning; a withdrawn critical control is a blocker. Readiness rules are configurable by standard pack, tenant, line, process, and workflow type.

## Audit cycles

The closable unit: a time-boxed compliance campaign (internal audit, surveillance cycle). Configurable workflow (data-driven states, transitions, allowed roles, blocking controls, required reasons) with a shipped default (`open → in progress → closed` + reopen). Each transition validates blocking controls and writes an audit entry. On close: snapshot all control evaluations + evidence references.

## Records & evidence

- **Record** — proof a specific activity occurred / a requirement was fulfilled (completed form, calibration certificate, audit report, review minutes). Created from a document template, a native form, or uploaded.
- **Evidence** — broader supporting artifact (files, photos, exports, links, native snapshots, notes, metrics), linked to what it supports, with a status (pending / submitted / accepted / rejected / replaced / withdrawn / expired). Critical evidence has owner, due date, retention.

## Native forms

Some controls are proven by filling an in-app form (e.g. an internal-audit report). **Form-builder (primary):** an admin defines fields (text, date, dropdown, checkbox, table…) in config; rendered generically; new form = no code. **Coded plugin (rare):** bespoke forms as registered React components. On finalize, a form record is snapshotted (frozen JSON) so later template edits don't rewrite history.

## Nonconformity & corrective action (CAPA)

Generic and universal: a **finding** (type: nonconformity / observation / opportunity / complaint; severity configurable) raised against a control, requirement, document, or cycle → one or more **actions** (correction / corrective action) with owner, due date, root-cause note → **verification** with closure approval.

## Roles & permissions

Three tiers (via Clerk org roles); author / reviewer / approver / owner are per-object **assignments**, not global roles.

| Role | Can do |
|------|--------|
| **manager** | Full control: approve documents, close/reopen cycles, configure standards/controls/forms/workflows, manage users. |
| **user** | Do the work: create/edit documents, submit for approval, fill forms, upload evidence, run evaluations. Cannot approve own documents or close cycles. |
| **external** | Read-only + download of approved/effective documents and closed cycles. No drafts, config, or in-progress work. |

Scoping: users are scoped to their process(es) (many-to-many) and, when present, their line — they see only their scope; managers see their org (or their line); external sees explicitly published artifacts across all processes. Every server read resolves `orgId` from Clerk, filters by it first, then applies role/line/process/shared visibility. Client-provided `orgId` is never authoritative.

## Dashboards & core views

Executive dashboard (readiness, coverage by standard/process, overdue actions, open findings, documents pending approval, expiring documents/evidence, upcoming audits); process workspace; standard coverage matrix; document-control workspace; action center. MVP-light first, expand later.

## Supporting infrastructure

- **Audit trail** — append-only, immutable; logs every state-changing action.
- **Notifications** — in-app, event-driven now; email deferred.
- **Snapshots** — frozen immutable JSON on cycle close and native-form finalize.
- **File storage** — Convex; signed downloads.

## Non-negotiable invariants

- Every record belongs to a tenant (`orgId`).
- Official documents are immutable once approved and effective.
- Editable external links are never official controlled files.
- Non-/partial-applicability requires justification and approval.
- Coverage must trace to processes and evidence, not only to documents.
- A process **and** a document can each satisfy requirements from multiple standards.
- A line can have local applicability, evidence, and owners.
- Every state transition writes an audit-trail event.
- External users see only explicitly published controlled files and evidence.
- Client-provided `orgId` is never trusted as authority.
- Audit trail and snapshots are append-only / immutable.
- Cycle-close and native-form-finalize snapshots are frozen JSON.

## Deferred (named, not built)

- Operational-data adapter; `calculated` + `external` compliance modes.
- Email notifications; external-editor API integration.
- Clause-equivalence auto-suggestion; full automated migration assistant UI.
- Risks, objectives, indicators (risk-based thinking, ISO 6.1).
- Native management-review workflow (ISO 9.3).
- Full audit program / checklist module beyond the generic cycle.
- Complaint/appeal-specific case workflows.

## MVP scope

Multi-tenant foundation; optional lines; 3-tier scoped roles (`manager`, `user`, `external`); process map with strategic/core/support/evaluation categories and parent-child hierarchy; standard-pack import for at least one standard, with a second structurally different standard working without code changes; multiple standards per tenant; pinned pack versions; applicability + justification + approval + review; requirement-to-process mapping; controlled document library with external editable URL, candidate upload, review/approval, official PDF, full lifecycle and immutable effective versions; controls + data-first rules; internal compliance modes (`manual_file`, `manual_status`, `native_form`, `justified_not_applicable`); audit cycles + closure guards + frozen snapshots; evidence/records; native forms; findings/actions; in-app notifications; append-only audit trail; coverage matrix; dashboard with gaps and overdue work; action center.

Defer: operational adapter and `calculated`/`external` execution; email notifications; full automated migration assistant; external-editor APIs; native management review; full audit module; risks/objectives/indicators; analytics; client portals beyond published-file access; electronic-signature semantics; parallel reviewers; configurable record-retention rules.

## Guiding principle

The product is not "a QMS for ISO 9001." It is a document-management, compliance, and evidence engine that loads normative configurations and (later) connects to operational data through adapters. The standard is data. Requirements are data. Controls, rules, phases, forms are data. Closure is a readiness evaluation. The engine stays ignorant of any specific standard, forever.
