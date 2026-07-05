# Agnostic QMS — Specification

## 1. Purpose

A standard-agnostic Quality Management System engine. The application never knows any specific standard (ISO 9001, ISO/IEC 17025, ISO/IEC 17043, ISO 14001, ISO 45001, internal policies, accreditation checklists, customer requirements). Standards, clauses, controls, forms, workflows, and rules are **data loaded at runtime**, never hardcoded. When a standard is published or updated, an administrator imports it through the app with zero code changes.

This is the core test of the design: **if the engine needs a specific standard to be built, it is not agnostic.** No standard is a build input.

## 1.1 MVP scope

The MVP ships a complete vertical slice:
- Multi-tenant foundation with optional lines, process hierarchy, and three roles: `manager`, `user`, `external`.
- Generic standard-pack import, multiple standards per tenant, and pinned pack versions.
- Requirement applicability decisions with justification, approval, review date, and audit trail.
- Controlled-document library with editable external source URL, candidate upload, review/approval, official PDF, immutable effective version, and typed requirement links.
- Data-first controls, internal compliance modes, configurable audit cycles, closure guards, frozen snapshots, coverage/readiness, evidence, records, native forms, findings/actions, notifications, and append-only audit trail.

`calculated` and `external` compliance modes are reserved but not implemented in the MVP. The operational adapter is a named boundary only.

## 2. Non-goals

- Not a port of the old `calaire-app2`. No compatibility, no shared code, no ISO 17043 / PSEA specifics.
- No participants, rounds, proficiency-testing data, or any operational/business domain in the engine. Those belong to a future **adapter** (deferred hook, see §11).
- Not shipping copyrighted ISO clause text. Seeds/imports carry clause **numbers, titles, and structure** only; licensed organizations enter full prose themselves.

## 3. Stack

- **Next.js + TypeScript** — web UI + API.
- **Convex** — database, backend functions, file storage.
- **Clerk** — authentication, native organizations, invites, roles (map to tenants).
- Config-as-data throughout: standards/clauses/controls/rules/forms/workflows are rows, never literals in `schema.ts`.

## 4. Tenancy & hierarchy

Multi-tenant SaaS. One deployment serves many organizations with hard data isolation (`orgId` on every tenant-owned row).

```
Organization (tenant)
  └─ Line / Unit          (OPTIONAL mid-level; small orgs skip it)
       └─ Process         (business process; content lives here)
            └─ documents, controls, forms, audit cycles
```

- **Line** groups processes and scopes a line-level manager. Optional — if absent, content sits directly under the org.
- A document/control has a **primary process** plus an optional **shared/global flag** for cross-cutting artifacts (e.g. a top-level quality manual) visible across processes/lines.

## 5. Core model — two layers

### 5.1 Permanent QMS (always-on)
Long-lived, continuously maintained:
- **Standards** and their **requirements** (nested clause tree + cross-standard equivalence links).
- **Documents** and **document versions** (controlled documents with full lifecycle).
- **Controls** (definitions) — the verifiable compliance units.
- **Evidence** and **records**.
- **Relationships** (document↔requirement, requirement↔requirement equivalence).
- **Audit trail**.

### 5.2 Audit cycles (the closable unit)
A time-boxed compliance campaign (e.g. an internal audit, a surveillance cycle). Replaces the old app's "round" with a generic, standard-agnostic container.
- Has a configurable **workflow** (default: `open → in progress → closed`, plus reopen).
- **Snapshots** control evaluations at close.
- **Blocks closure** on failing critical controls.

## 6. Standards & requirements

- A **standard pack** = a versioned, structured representation of a standard: name, version/year, issuing body, status. "Pack" because it is imported and versioned as a unit.
- A **requirement** = a clause. Stored as a **nested tree** (parent pointer + order) so `7.5.1` sits under `7.5` under `7`, enabling section rollups.
- Requirements carry an optional **type** classification (governance, leadership, planning, support, operation, performance-evaluation, improvement, risk, competence, documented-information, customer/interested-party, technical, legal/regulatory) so the app can reason about coverage. Types are configurable data, not fixed.
- **Cross-standard equivalence links** relate one requirement to another (e.g. 9001-7.5 ≈ 17025-8.3). Manual for now; auto-suggestion deferred.
- Loaded via an **import feature** accepting a generic shape: `standardPack → [requirements: {number, title, type?, parentNumber, order}]`. Any standard fits this shape. No standard-specific fields.

### 6.1 Standard-pack versioning & migration
When a standard is revised, historical mappings are **never overwritten**:
- Existing applicability/coverage mappings stay linked to the **old pack version**.
- The MVP supports a limited migration diff between pack versions and keeps existing mappings pinned. A full migration wizard/assistant UI is deferred.
- Audit history shows **which pack version was in force at any point in time**.
This is the concrete mechanism behind "ISO updates later, zero code change": the update is a new pack version imported through the app.

### 6.2 Requirement applicability (per tenant / site / process)
Applicability is a **first-class decision**, distinct from coverage. For a given org (and optionally line/process), each requirement can be: **applicable**, **not applicable**, **partially applicable**, **applicable to selected lines/processes only**, or **replaced by an equivalent requirement**. Any non-/partial-applicability decision requires **justification, approver, date, scope, and review date**, and writes an audit entry. Only *applicable* requirements count toward coverage/readiness.

## 7. Document control (ISO 7.5, universal)

Documents have a configurable **document type** (manual, policy, procedure, process characterization, work instruction, form, template, plan, report, protocol, checklist, matrix, external document, record format). Types are data.

Controlled documents carry versions moving through a **fixed** lifecycle (this is the one thing ISO genuinely standardizes):

```
draft → under review → (changes requested) → approved → effective (effectiveDate)
      → under revision → superseded → obsolete → withdrawn → archived
```

Each version tracks **preparer, reviewer, approver**, effective date, withdrawal date, file, and change summary. **Transitions are fixed; approver roles are configurable.** Preparer ≠ approver (segregation of duties).

### 7.1 Editable source vs controlled file
The **editable source** lives outside the app as a link (Google Drive, Microsoft 365, or any external editor) — the app does not embed an editor. Flow:
1. User edits at the external editable URL.
2. A **candidate version** (file) is uploaded into the app for review.
3. Reviewers approve / reject / request changes.
4. An authorized approver approves; the final **approved file (PDF)** is attached.
5. The app marks that file the **official controlled version** — immutable once approved and effective.
6. Approval, effective date, superseded versions, and audit history are recorded.

External users / clients never receive editable links — only published official files (§15). External-editor **API integrations** (Drive/M365) are deferred; the link + manual candidate upload works day one.

### 7.2 Document ↔ requirement links (typed)
A document maps to requirements with a **type** carrying compliance meaning:
- **covers** — fully satisfies the clause.
- **partially covers** — contributes but not alone.
- **supports** — supporting material.
- **evidences / verifies / monitors** — proves, confirms, or tracks it in practice.
- **replaces / justifies N/A** — supersedes an equivalent requirement, or argues non-applicability.

One document may map to many requirements across many standards (cross-standard coverage).

## 8. Controls (the agnostic heart)

A **control** = one verifiable thing you must prove to be compliant. Rich, rule-bearing:

- `code`, `name`, `description`
- `phase` (from the cycle workflow config)
- `criticality`
- `blocksClosure` (bool)
- `allowsNotApplicable`, `allowsJustification` (bool)
- `complianceMode` (how it is proven — §9)
- `evaluationRule` (data-first rule — §10)
- `relatedDocumentId`, `formId`
- `relatedRequirements[]` (which clauses it satisfies)
- `processId` (+ optional shared flag)

**Definition vs evaluation:** the control **definition** lives permanently in the QMS and is reused across cycles. Each **audit cycle** stores a per-control **evaluation record** (pass/fail, evidence used, who, when) — a snapshot. This gives both a live "current compliance" view between audits and frozen per-cycle history.

**Compliance = evaluate all controls.** Closure of a cycle is a control-evaluation result, not a function written for any specific standard.

## 9. Compliance modes (how a control is proven)

Built now (internal, no external data needed):
- **manual_file** — upload an evidence file.
- **manual_status** — a person marks it done.
- **native_form** — fill an in-app form and finalize it (§12).
- **justified_not_applicable** — provide a reason + approval.

Reserved (need the deferred adapter, §11 — declared, not built):
- **calculated** — auto-proven from operational/business data.
- **external** — proven by another system.

## 10. Rules (data-first, code escape hatch)

Every control decides pass/fail via a **rule**. Hybrid model:

- **Data rules (the ~90%)** — built in an admin UI (field / operator / value, with `all`/`any` grouping). Stored as JSON, editable without deploy. A small interpreter supports operators like `eq`, `gte`, `lte`, `exists`, `empty`, `all`, `any`.

  ```json
  { "all": [
    { "field": "status", "op": "eq", "value": "finalized" },
    { "field": "snapshots", "op": "gte", "value": 1 }
  ]}
  ```

- **Code rules (rare)** — a control may instead name a registered TypeScript function for logic too complex for the interpreter. Escape hatch only.

Same hybrid shape applies to native forms (§12).

## 11. Adapter (deferred hook)

The engine never queries business/operational data directly. A future **adapter** is the named boundary through which a domain (e.g. a lab's operational system) answers business questions. Not built now — no operational domain exists. `calculated` and `external` compliance modes light up only when an adapter is present. Documented so the boundary stays honest.

## 12. Native forms (form-builder primary)

Some controls are proven by filling an in-app form (e.g. an internal-audit report, a management-review record).

- **Form-builder (primary)** — an admin defines fields (text, date, dropdown, checkbox, table…) in config; the app renders them generically. New form = no code.
- **Coded plugin (rare)** — genuinely bespoke forms provided as React components registered by name.

On **finalize**, a form record is **snapshotted** (frozen JSON) so later template edits do not rewrite history.

## 13. Records vs evidence

Two related but distinct concepts:
- **Record** — proof that a specific activity occurred or a requirement was fulfilled (a completed form, calibration certificate, audit report, review minutes). Often created from a controlled-document template or a native form.
- **Evidence** — broader: any artifact supporting a requirement/control/finding/risk/CAPA/objective (files, photos, exports, links, native snapshots, notes, metrics). Every evidence item is linked to what it supports and carries a status (pending / submitted / accepted / rejected / replaced / withdrawn / expired). Critical evidence has owner, due date, and retention.

## 14. Coverage & readiness engine

Generalizes cycle "closure" into a **readiness engine** that evaluates whether a **scope** is ready/compliant. Scopes: process, line, standard pack, audit cycle (and later: site, management review, CAPA, certification scope, project).

- **Per-requirement coverage status** is computed, never a raw count of linked documents: `covered / partially covered / uncovered / not applicable / needs review / stale evidence / blocked by overdue action`. A requirement counts as *covered* only when mapped elements are current, approved/effective where required, and backed by recent evidence when recurrence is expected.
- **Rule results** have three levels, not just pass/fail: **pass / warning / blocker** (plus not-applicable and pending while work is incomplete). A missing final file may be a *warning*; a withdrawn critical control is a *blocker*.
- Readiness rules are configurable by standard pack, tenant, line, process, and workflow type — same data-first + code-hatch model as control rules (§10).

## 15. Nonconformity & corrective action (CAPA, ISO 10)

Generic and universal:
- **Finding** — raised against a control, clause/requirement, document, or cycle. Has a `type`: nonconformity / observation / opportunity / complaint (severity configurable: critical/major/minor/observation).
- **Action(s)** — correction / corrective action spawned from a finding: owner, due date, status; optional root-cause note.
- **Verification** — confirms the action was effective, with closure approval.

Complaint/appeal/deviation-specific workflows are domain color and deferred.

## 16. Audit cycles & workflow

- Workflow is **configurable** (data-driven states, transitions, allowed roles, blocking controls, required reasons) but **ships a sane default** (`open → in progress → closed` + reopen with reason). Most orgs never customize it.
- Each transition validates blocking controls and writes an audit entry.
- On **close**: snapshot all control evaluations + evidence references.

## 17. Roles & access

Three tiers (via Clerk org roles). Author / reviewer / approver / owner are per-object **assignments** (fields on documents, actions, processes), not extra global roles.

| Role | Can do |
|------|--------|
| **manager** | Full control: approve documents, close/reopen cycles, configure standards/clauses/controls/forms/workflows, manage users. |
| **user** | Do the work: create/edit documents, submit for approval, fill forms, upload evidence, run control evaluations. **Cannot** approve own documents or close cycles. |
| **external** | Read-only + download of approved/effective documents and closed cycles. No drafts, no config, no in-progress work. |

**Scoping:**
- Users are scoped to their **process(es)** (many-to-many) — and, when present, their **line**. They see only their scope.
- Managers see their whole org (or their line, for a line-manager).
- **External** sees **published** artifacts across **all** processes (client / top-management view).
- Shared/global-flagged documents are visible beyond their primary process.
All server reads apply `orgId` first, then role/line/process/shared scoping. `orgId` from the client is never authoritative; it is resolved from Clerk through the backend auth helper.

## 18. Global vs local (site-scoped) elements

The system supports both **global** and **local** QMS elements. A corporate procedure may apply to every line/process; a local work instruction may apply to one line only. This is the same mechanism as the shared/global flag (§4) plus per-scope applicability (§6.2): elements resolve at org level or are scoped to a line/process.

## 19. Supporting infrastructure

- **Audit trail** — append-only, immutable. Logs all state-changing actions (approvals, control evaluations, cycle transitions, finding/action changes, config edits). Never editable.
- **Notifications** — in-app, event-driven now (document assigned for review, action due, cycle closed). **Email deferred** (hook declared, not wired).
- **Snapshots** — frozen immutable JSON on cycle close and on native-form finalize.
- **File storage** — Convex storage; signed downloads.
- **Dashboards / core views** (MVP-light, expand later) — executive dashboard (readiness, coverage by standard/process, overdue actions, open findings, expiring docs/evidence), process workspace, standard coverage matrix, document-control workspace, action center.

## 20. Non-negotiable invariants

- Every record belongs to a tenant (`orgId`).
- Official documents are immutable once approved and effective.
- Editable external links are never official controlled files.
- Non-/partial-applicability requires justification and approval.
- Requirement coverage must trace to processes and evidence, not only to documents.
- A process **and** a document can each satisfy requirements from multiple standards.
- A line can have local applicability, evidence, and owners.
- Every state transition writes an audit-trail event.
- External users see only explicitly published controlled files and evidence.
- `orgId` from the client is never trusted as authority.
- Audit trail and snapshots are append-only / immutable.
- Cycle-close and native-form-finalize snapshots are frozen JSON.

## 21. Deferred (named, not built)

- Adapter for operational data; `calculated` + `external` compliance modes.
- Email notifications.
- Clause equivalence auto-suggestion; full automated standard-pack migration assistant UI.
- External-editor API integration (Google Drive / Microsoft 365).
- Complaint/appeal-specific case workflows.
- **Risks, objectives, indicators** (risk-based thinking, ISO 6.1) — entities reserved.
- **Native management-review workflow** (ISO 9.3) — entity reserved.
- **Audit program / audit / checklist module** beyond the generic cycle — reserved.
- Electronic-signature semantics, parallel-reviewer workflows, record-retention rules, multi-language (open decisions, to be grilled later).

## 22. Guiding principle

The product is **not** "a QMS for ISO 9001." It is a document-management, compliance, and evidence engine that loads normative configurations and (later) connects to operational data through adapters. The standard is data. Requirements are data. Controls, rules, phases, forms are data. Closure is a readiness evaluation. The engine stays ignorant of any specific standard, forever.
