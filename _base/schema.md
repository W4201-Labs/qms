# Agnostic QMS — Convex Schema

Data model for `convex/schema.ts`. **Every tenant-owned table is scoped by `orgId`.** No standard-specific literals anywhere — standards, clauses, controls, rules, forms, and workflows are data rows. Types below are conceptual; translate to Convex validators (`v.*`) at implementation.

Convention:
- All tables implicitly have `_id` and `_creationTime` (Convex built-ins).
- `orgId` is the tenant boundary on every tenant-owned row; index every such table by `orgId`.
- IDs written as `Id<"table">`.

---

## Tenancy & org structure

### organizations
The tenant. Mirrors a Clerk organization. This is the root tenant row; child tables reference it through `orgId`.
```
clerkOrgId: string        // link to Clerk
name: string
status: "active" | "suspended"
settings: object          // org-level config (approver-role mapping, etc.)
```

### lines
Optional mid-level. Absent for small orgs.
```
orgId: Id<"organizations">
name: string
managerUserId?: Id<"users">
```
Index: `by_org`.

### processes
Business process. Content hangs off processes.
```
orgId: Id<"organizations">
lineId?: Id<"lines">      // null => directly under org
name: string
description?: string
```
Index: `by_org`, `by_line`.

### users
App user, mirrors a Clerk user within an org.
```
orgId: Id<"organizations">
clerkUserId: string
email: string
name: string
role: "manager" | "user" | "external"
lineId?: Id<"lines">      // for line-scoped managers/users
status: "active" | "invited" | "disabled"
```
Index: `by_org`, `by_clerkUser`.

### userProcesses
Many-to-many user ↔ process scoping.
```
orgId: Id<"organizations">
userId: Id<"users">
processId: Id<"processes">
```
Index: `by_user`, `by_process`.

---

## Standards & requirements

### standardPacks
A standard imported/versioned as a unit. Multiple version rows can exist for the same logical standard; mappings pin to a specific pack version.
```
orgId: Id<"organizations">
name: string              // imported label; NO hardcoded enum
version: string           // "2015", "2017"; distinct row per version
issuingBody?: string
supersedesPackId?: Id<"standardPacks">   // prior version, for migration
status: "draft" | "active" | "retired"
```
Index: `by_org`, `by_supersedes`.

### requirements
Nested clause tree. Numbers/titles/structure only (no copyrighted prose unless the licensed org enters it in `text`).
```
orgId: Id<"organizations">
standardPackId: Id<"standardPacks">
parentId?: Id<"requirements">   // null => top-level clause
number: string                  // "7.5.1"
title: string
text?: string                   // full prose entered by licensed org
type?: string                   // governance|support|operation|... (config, not enum)
order: number
criticality?: "low" | "medium" | "high"
status: "active" | "retired"
```
Index: `by_pack`, `by_parent`.

### requirementApplicability
First-class applicability decision per org/line/process (distinct from coverage).
```
orgId: Id<"organizations">
requirementId: Id<"requirements">
scopeKind: "org" | "line" | "process"
scopeId?: string                // lineId or processId; null when org-wide
decision: "applicable" | "not_applicable" | "partial"
             | "selected_scope" | "replaced"
replacedByRequirementId?: Id<"requirements">
justification?: string          // required unless "applicable"
approvedByUserId?: Id<"users">
decidedAt?: number
reviewDate?: number
```
Index: `by_requirement`, `by_scope`.
Rule: decisions other than `applicable` require `justification`, `approvedByUserId`, `decidedAt`, scope, and `reviewDate`, and must write audit trail.

### requirementEquivalences
Cross-standard links (9001-7.5 ≈ 17025-8.3). Manual.
```
orgId: Id<"organizations">
requirementA: Id<"requirements">
requirementB: Id<"requirements">
note?: string
```
Index: `by_requirementA`, `by_requirementB`.

---

## Documents & versions

### documents
Controlled document (metadata; versions hold files).
```
orgId: Id<"organizations">
processId: Id<"processes">
shared: boolean                 // cross-process/line visibility
docType: string                 // manual|policy|procedure|WI|form|... (config)
code: string
name: string
description?: string
externalEditableUrl?: string    // Google Drive / M365 source link (not official)
ownerUserId?: Id<"users">
status: "active" | "obsolete"
```
Index: `by_org`, `by_process`.

### documentVersions
Full ISO lifecycle. Transitions fixed; approver role configurable via org settings. A version starts as a **candidate** upload (`draft`/`under_review`); the approved **official file** is immutable once `effective`.
```
orgId: Id<"organizations">
documentId: Id<"documents">
versionLabel: string            // "1.0", "2.1"
status: "draft" | "under_review" | "changes_requested" | "approved"
      | "effective" | "under_revision" | "superseded"
      | "obsolete" | "withdrawn" | "archived"
candidateFileId?: Id<"_storage">   // uploaded for review
officialFileId?: Id<"_storage">    // approved PDF, immutable
changeSummary?: string
preparerUserId?: Id<"users">
reviewerUserId?: Id<"users">
approverUserId?: Id<"users">
effectiveDate?: number
withdrawalDate?: number
```
Index: `by_document`, `by_status`.
Rule: once `status = "effective"` with `officialFileId`, official file metadata and content are immutable. `preparerUserId` and `approverUserId` must be different users.

### documentRequirementLinks
Typed coverage links.
```
orgId: Id<"organizations">
documentId: Id<"documents">
requirementId: Id<"requirements">
linkType: "covers" | "partially_covers" | "supports" | "evidences"
        | "verifies" | "monitors" | "replaces" | "justifies_na"
note?: string
```
Index: `by_document`, `by_requirement`.

---

## Controls

### controls
Permanent control **definition**. Reused across cycles.
```
orgId: Id<"organizations">
processId: Id<"processes">
shared: boolean
code: string
name: string
description?: string
phase?: string                  // references a workflow state key
criticality: "low" | "medium" | "high"
blocksClosure: boolean
allowsNotApplicable: boolean
allowsJustification: boolean
complianceMode: "manual_file" | "manual_status" | "native_form"
              | "justified_not_applicable"
              | "calculated" | "external"   // last two reserved/deferred
evaluationRule: object          // data rule JSON (see qm-spec §10)
ruleFunctionName?: string       // escape hatch: named code rule
relatedDocumentId?: Id<"documents">
formId?: Id<"forms">
status: "active" | "retired"
```
Index: `by_org`, `by_process`.

### controlRequirements
Which clauses a control satisfies (many-to-many).
```
orgId: Id<"organizations">
controlId: Id<"controls">
requirementId: Id<"requirements">
```
Index: `by_control`, `by_requirement`.

---

## Audit cycles & evaluations

### workflows
Configurable cycle workflow (a default row is seeded per org).
```
orgId: Id<"organizations">
name: string
isDefault: boolean
states: array<{ key: string, label: string, order: number }>
transitions: array<{
  from: string, to: string,
  allowedRoles: string[],
  requiresReason: boolean,
  blockingControlCriticality?: "high" | "medium" | "low"
}>
```
Index: `by_org`.

### auditCycles
The closable campaign.
```
orgId: Id<"organizations">
processId?: Id<"processes">     // scope; null => org-wide
lineId?: Id<"lines">
workflowId: Id<"workflows">
name: string
currentState: string            // matches a workflow state key
standardPackIds: Id<"standardPacks">[]  // which packs this cycle covers
openedAt: number
closedAt?: number
```
Index: `by_org`, `by_process`.

### controlEvaluations
Per-cycle per-control snapshot (definition/evaluation split).
```
orgId: Id<"organizations">
cycleId: Id<"auditCycles">
controlId: Id<"controls">
result: "pass" | "warning" | "blocker" | "not_applicable" | "pending"
mode: string                    // resolved compliance mode used
evidenceIds: Id<"evidence">[]
justification?: string
evaluatedByUserId?: Id<"users">
evaluatedAt?: number
frozen: boolean                 // true once cycle closed
```
Index: `by_cycle`, `by_control`.
Rule: evaluations with `frozen = true` cannot be updated.

---

## Evidence, forms, records

### records
Proof a specific activity occurred / a requirement was fulfilled (distinct from broad evidence). Often produced from a document template or a native form.
```
orgId: Id<"organizations">
processId: Id<"processes">
recordType: string              // config (calibration cert, review minutes, ...)
sourceKind?: "document" | "form_record" | "upload"
sourceId?: string
fileId?: Id<"_storage">
label: string
createdByUserId?: Id<"users">
retentionUntil?: number
```
Index: `by_org`, `by_process`.

### evidence
Broad supporting artifact. Linked to what it supports.
```
orgId: Id<"organizations">
processId: Id<"processes">
fileId?: Id<"_storage">
externalRef?: string
label: string
supportsKind: "requirement" | "control" | "finding" | "capa" | "cycle"
supportsId: string
status: "pending" | "submitted" | "accepted" | "rejected" | "replaced" | "withdrawn" | "expired"
ownerUserId?: Id<"users">
dueDate?: number
retentionUntil?: number
publishedToExternal: boolean    // explicit external visibility; false by default
```
Index: `by_org`, `by_process`, `by_supports`.

### forms
Native form **definition** (form-builder schema or plugin name).
```
orgId: Id<"organizations">
name: string
kind: "builder" | "plugin"
schema?: object                 // field definitions when kind = builder
pluginName?: string             // registered component when kind = plugin
```
Index: `by_org`.

### formRecords
A filled form instance.
```
orgId: Id<"organizations">
formId: Id<"forms">
processId: Id<"processes">
data: object                    // field values
status: "draft" | "finalized"
finalizedByUserId?: Id<"users">
finalizedAt?: number
snapshotId?: Id<"snapshots">    // frozen JSON created at finalize
```
Index: `by_form`, `by_process`.
Rule: finalized records are immutable except for explicit administrative void/supersede flows added later.

---

## CAPA

### findings
```
orgId: Id<"organizations">
processId?: Id<"processes">
type: "nonconformity" | "observation" | "opportunity" | "complaint"
title: string
description?: string
sourceKind: "control" | "requirement" | "document" | "cycle"
sourceId: string                // id of the linked entity
status: "open" | "in_progress" | "closed"
raisedByUserId?: Id<"users">
```
Index: `by_org`, `by_process`.

### actions
Correction / corrective action under a finding.
```
orgId: Id<"organizations">
findingId: Id<"findings">
kind: "correction" | "corrective_action"
description: string
ownerUserId?: Id<"users">
dueDate?: number
status: "open" | "done"
verifiedByUserId?: Id<"users">
verifiedAt?: number
verificationNote?: string
closedApprovedByUserId?: Id<"users">
closedApprovedAt?: number
```
Index: `by_finding`.

---

## Snapshots, audit, notifications

### snapshots
Frozen immutable JSON (cycle close, form finalize).
```
orgId: Id<"organizations">
kind: "cycle_close" | "form_finalize"
subjectId: string               // cycleId or formRecordId
payload: object                 // full frozen content
createdByUserId?: Id<"users">
```
Index: `by_org`, `by_subject`.

### auditTrail
Append-only. Never updated or deleted.
```
orgId: Id<"organizations">
actorUserId?: Id<"users">
action: string                  // "document.approved", "cycle.closed", ...
entityKind: string
entityId: string
metadata?: object
createdAt: number
```
Index: `by_org`, `by_entity`.

### notifications
In-app, event-driven (email deferred).
```
orgId: Id<"organizations">
recipientUserId: Id<"users">
kind: string                    // "review_assigned", "action_due", "cycle_closed"
message: string
entityKind?: string
entityId?: string
readAt?: number
```
Index: `by_recipient`.

---

## Reserved (deferred — do NOT create yet)

Named so the boundary stays visible; not built in the MVP:
- `risks`, `objectives`, `indicators` — risk-based thinking (ISO 6.1).
- `managementReviews` — native ISO 9.3 workflow (inputs/outputs → actions).
- `auditPrograms`, `auditChecklistItems` — full audit module beyond the generic cycle.
- adapter tables — operational-data boundary powering `calculated`/`external` modes.
- full migration-wizard state tables — MVP keeps diff/pinning minimal in `migration.ts`.

## Indexing / isolation notes

- Every query filters by `orgId` first — enforce in a shared auth helper, never trust client input.
- Access scoping (process/line/role) is applied on top of `orgId` in the server functions, not in the schema.
- Applicability (`requirementApplicability`) gates coverage: only *applicable* requirements count toward readiness.
- `calculated` / `external` compliance modes and any adapter tables are **not** created yet — reserved.
- `auditTrail`, `snapshots`, frozen `controlEvaluations`, finalized `formRecords`, and effective official `documentVersions` are immutable through normal mutations.
- Every state transition writes `auditTrail`.
