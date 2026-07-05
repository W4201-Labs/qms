// convex/schema.ts
// Generic, standard-agnostic data model. NO standard-specific literal anywhere:
// standard names, clause numbers, control codes, form fields, and workflows are
// DATA rows, never enums baked into the schema. Every tenant-owned table is
// scoped by `orgId` and indexed `by_org`. See _base/schema.md for the contract.

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // -------------------------------------------------------------------------
  // Tenancy & org structure
  // -------------------------------------------------------------------------
  organizations: defineTable({
    clerkOrgId: v.string(),
    name: v.string(),
    status: v.union(v.literal("active"), v.literal("suspended")),
    settings: v.optional(v.any()),
  }).index("by_clerkOrg", ["clerkOrgId"]),

  lines: defineTable({
    orgId: v.id("organizations"),
    name: v.string(),
    managerUserId: v.optional(v.id("users")),
  }).index("by_org", ["orgId"]),

  processes: defineTable({
    orgId: v.id("organizations"),
    lineId: v.optional(v.id("lines")),
    parentProcessId: v.optional(v.id("processes")),
    name: v.string(),
    // strategic | core | support | evaluation — configurable data, not an enum gate
    category: v.optional(v.string()),
    description: v.optional(v.string()),
  })
    .index("by_org", ["orgId"])
    .index("by_line", ["orgId", "lineId"]),

  users: defineTable({
    orgId: v.id("organizations"),
    clerkUserId: v.string(),
    email: v.string(),
    name: v.string(),
    role: v.union(v.literal("manager"), v.literal("user"), v.literal("external")),
    lineId: v.optional(v.id("lines")),
    status: v.union(v.literal("active"), v.literal("invited"), v.literal("disabled")),
  })
    .index("by_org", ["orgId"])
    .index("by_clerkUser", ["clerkUserId"]),

  userProcesses: defineTable({
    orgId: v.id("organizations"),
    userId: v.id("users"),
    processId: v.id("processes"),
  })
    .index("by_org", ["orgId"])
    .index("by_user", ["orgId", "userId"])
    .index("by_process", ["orgId", "processId"]),

  // -------------------------------------------------------------------------
  // Standards & requirements
  // -------------------------------------------------------------------------
  standardPacks: defineTable({
    orgId: v.id("organizations"),
    name: v.string(), // imported label; NO hardcoded enum
    version: v.string(),
    issuingBody: v.optional(v.string()),
    supersedesPackId: v.optional(v.id("standardPacks")),
    status: v.union(v.literal("draft"), v.literal("active"), v.literal("retired")),
  })
    .index("by_org", ["orgId"])
    .index("by_supersedes", ["orgId", "supersedesPackId"]),

  requirements: defineTable({
    orgId: v.id("organizations"),
    standardPackId: v.id("standardPacks"),
    parentId: v.optional(v.id("requirements")),
    number: v.string(),
    title: v.string(),
    text: v.optional(v.string()), // full prose entered by licensed org
    type: v.optional(v.string()), // configurable classification, not an enum
    order: v.number(),
    criticality: v.optional(
      v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    ),
    status: v.union(v.literal("active"), v.literal("retired")),
  })
    .index("by_org", ["orgId"])
    .index("by_pack", ["orgId", "standardPackId"])
    .index("by_parent", ["orgId", "parentId"]),

  requirementApplicability: defineTable({
    orgId: v.id("organizations"),
    requirementId: v.id("requirements"),
    scopeKind: v.union(v.literal("org"), v.literal("line"), v.literal("process")),
    scopeId: v.optional(v.string()),
    decision: v.union(
      v.literal("applicable"),
      v.literal("not_applicable"),
      v.literal("partial"),
      v.literal("selected_scope"),
      v.literal("replaced"),
    ),
    replacedByRequirementId: v.optional(v.id("requirements")),
    justification: v.optional(v.string()),
    approvedByUserId: v.optional(v.id("users")),
    decidedAt: v.optional(v.number()),
    reviewDate: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_requirement", ["orgId", "requirementId"]),

  requirementEquivalences: defineTable({
    orgId: v.id("organizations"),
    requirementA: v.id("requirements"),
    requirementB: v.id("requirements"),
    note: v.optional(v.string()),
  })
    .index("by_org", ["orgId"])
    .index("by_requirementA", ["orgId", "requirementA"])
    .index("by_requirementB", ["orgId", "requirementB"]),

  // -------------------------------------------------------------------------
  // Documents & versions
  // -------------------------------------------------------------------------
  documents: defineTable({
    orgId: v.id("organizations"),
    processId: v.id("processes"),
    shared: v.boolean(),
    docType: v.string(), // config
    code: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    externalEditableUrl: v.optional(v.string()),
    ownerUserId: v.optional(v.id("users")),
    status: v.union(v.literal("active"), v.literal("obsolete")),
  })
    .index("by_org", ["orgId"])
    .index("by_process", ["orgId", "processId"]),

  documentVersions: defineTable({
    orgId: v.id("organizations"),
    documentId: v.id("documents"),
    versionLabel: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("under_review"),
      v.literal("changes_requested"),
      v.literal("approved"),
      v.literal("effective"),
      v.literal("under_revision"),
      v.literal("superseded"),
      v.literal("obsolete"),
      v.literal("withdrawn"),
      v.literal("archived"),
    ),
    candidateFileId: v.optional(v.id("_storage")),
    officialFileId: v.optional(v.id("_storage")),
    changeSummary: v.optional(v.string()),
    preparerUserId: v.optional(v.id("users")),
    reviewerUserId: v.optional(v.id("users")),
    approverUserId: v.optional(v.id("users")),
    effectiveDate: v.optional(v.number()),
    withdrawalDate: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_document", ["orgId", "documentId"])
    .index("by_status", ["orgId", "status"]),

  documentRequirementLinks: defineTable({
    orgId: v.id("organizations"),
    documentId: v.id("documents"),
    requirementId: v.id("requirements"),
    linkType: v.union(
      v.literal("covers"),
      v.literal("partially_covers"),
      v.literal("supports"),
      v.literal("evidences"),
      v.literal("verifies"),
      v.literal("monitors"),
      v.literal("replaces"),
      v.literal("justifies_na"),
    ),
    note: v.optional(v.string()),
  })
    .index("by_org", ["orgId"])
    .index("by_document", ["orgId", "documentId"])
    .index("by_requirement", ["orgId", "requirementId"]),

  // -------------------------------------------------------------------------
  // Controls
  // -------------------------------------------------------------------------
  controls: defineTable({
    orgId: v.id("organizations"),
    processId: v.id("processes"),
    shared: v.boolean(),
    code: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    phase: v.optional(v.string()), // references a workflow state key
    criticality: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    blocksClosure: v.boolean(),
    allowsNotApplicable: v.boolean(),
    allowsJustification: v.boolean(),
    complianceMode: v.union(
      v.literal("manual_file"),
      v.literal("manual_status"),
      v.literal("native_form"),
      v.literal("justified_not_applicable"),
      v.literal("calculated"), // reserved/deferred
      v.literal("external"), // reserved/deferred
    ),
    evaluationRule: v.optional(v.any()), // data rule JSON (engine/types Rule)
    ruleFunctionName: v.optional(v.string()),
    relatedDocumentId: v.optional(v.id("documents")),
    formId: v.optional(v.id("forms")),
    status: v.union(v.literal("active"), v.literal("retired")),
  })
    .index("by_org", ["orgId"])
    .index("by_process", ["orgId", "processId"]),

  controlRequirements: defineTable({
    orgId: v.id("organizations"),
    controlId: v.id("controls"),
    requirementId: v.id("requirements"),
  })
    .index("by_org", ["orgId"])
    .index("by_control", ["orgId", "controlId"])
    .index("by_requirement", ["orgId", "requirementId"]),

  // -------------------------------------------------------------------------
  // Audit cycles & evaluations
  // -------------------------------------------------------------------------
  workflows: defineTable({
    orgId: v.id("organizations"),
    name: v.string(),
    isDefault: v.boolean(),
    states: v.array(
      v.object({ key: v.string(), label: v.string(), order: v.number() }),
    ),
    transitions: v.array(
      v.object({
        from: v.string(),
        to: v.string(),
        allowedRoles: v.array(v.string()),
        requiresReason: v.boolean(),
        blockingControlCriticality: v.optional(
          v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
        ),
      }),
    ),
  }).index("by_org", ["orgId"]),

  auditCycles: defineTable({
    orgId: v.id("organizations"),
    processId: v.optional(v.id("processes")),
    lineId: v.optional(v.id("lines")),
    workflowId: v.id("workflows"),
    name: v.string(),
    currentState: v.string(),
    standardPackIds: v.array(v.id("standardPacks")),
    openedAt: v.number(),
    closedAt: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_process", ["orgId", "processId"]),

  controlEvaluations: defineTable({
    orgId: v.id("organizations"),
    cycleId: v.id("auditCycles"),
    controlId: v.id("controls"),
    result: v.union(
      v.literal("pass"),
      v.literal("warning"),
      v.literal("blocker"),
      v.literal("not_applicable"),
      v.literal("pending"),
    ),
    mode: v.string(),
    evidenceIds: v.array(v.id("evidence")),
    justification: v.optional(v.string()),
    evaluatedByUserId: v.optional(v.id("users")),
    evaluatedAt: v.optional(v.number()),
    frozen: v.boolean(),
  })
    .index("by_org", ["orgId"])
    .index("by_cycle", ["orgId", "cycleId"])
    .index("by_control", ["orgId", "controlId"]),

  // -------------------------------------------------------------------------
  // Evidence, forms, records
  // -------------------------------------------------------------------------
  records: defineTable({
    orgId: v.id("organizations"),
    processId: v.id("processes"),
    recordType: v.string(),
    sourceKind: v.optional(
      v.union(v.literal("document"), v.literal("form_record"), v.literal("upload")),
    ),
    sourceId: v.optional(v.string()),
    fileId: v.optional(v.id("_storage")),
    label: v.string(),
    createdByUserId: v.optional(v.id("users")),
    retentionUntil: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_process", ["orgId", "processId"]),

  evidence: defineTable({
    orgId: v.id("organizations"),
    processId: v.id("processes"),
    fileId: v.optional(v.id("_storage")),
    externalRef: v.optional(v.string()),
    label: v.string(),
    supportsKind: v.union(
      v.literal("requirement"),
      v.literal("control"),
      v.literal("finding"),
      v.literal("capa"),
      v.literal("cycle"),
    ),
    supportsId: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("submitted"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("replaced"),
      v.literal("withdrawn"),
      v.literal("expired"),
    ),
    ownerUserId: v.optional(v.id("users")),
    dueDate: v.optional(v.number()),
    retentionUntil: v.optional(v.number()),
    publishedToExternal: v.boolean(),
  })
    .index("by_org", ["orgId"])
    .index("by_process", ["orgId", "processId"])
    .index("by_supports", ["orgId", "supportsKind", "supportsId"]),

  forms: defineTable({
    orgId: v.id("organizations"),
    name: v.string(),
    kind: v.union(v.literal("builder"), v.literal("plugin")),
    schema: v.optional(v.any()), // FormSchema when kind = builder
    pluginName: v.optional(v.string()),
  }).index("by_org", ["orgId"]),

  formRecords: defineTable({
    orgId: v.id("organizations"),
    formId: v.id("forms"),
    processId: v.id("processes"),
    data: v.any(),
    status: v.union(v.literal("draft"), v.literal("finalized")),
    finalizedByUserId: v.optional(v.id("users")),
    finalizedAt: v.optional(v.number()),
    snapshotId: v.optional(v.id("snapshots")),
  })
    .index("by_org", ["orgId"])
    .index("by_form", ["orgId", "formId"])
    .index("by_process", ["orgId", "processId"]),

  // -------------------------------------------------------------------------
  // CAPA
  // -------------------------------------------------------------------------
  findings: defineTable({
    orgId: v.id("organizations"),
    processId: v.optional(v.id("processes")),
    type: v.union(
      v.literal("nonconformity"),
      v.literal("observation"),
      v.literal("opportunity"),
      v.literal("complaint"),
    ),
    title: v.string(),
    description: v.optional(v.string()),
    sourceKind: v.union(
      v.literal("control"),
      v.literal("requirement"),
      v.literal("document"),
      v.literal("cycle"),
    ),
    sourceId: v.string(),
    status: v.union(
      v.literal("open"),
      v.literal("in_progress"),
      v.literal("closed"),
    ),
    raisedByUserId: v.optional(v.id("users")),
  })
    .index("by_org", ["orgId"])
    .index("by_process", ["orgId", "processId"]),

  actions: defineTable({
    orgId: v.id("organizations"),
    findingId: v.id("findings"),
    kind: v.union(v.literal("correction"), v.literal("corrective_action")),
    description: v.string(),
    ownerUserId: v.optional(v.id("users")),
    dueDate: v.optional(v.number()),
    status: v.union(v.literal("open"), v.literal("done")),
    rootCause: v.optional(v.string()),
    verifiedByUserId: v.optional(v.id("users")),
    verifiedAt: v.optional(v.number()),
    verificationNote: v.optional(v.string()),
    closedApprovedByUserId: v.optional(v.id("users")),
    closedApprovedAt: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_finding", ["orgId", "findingId"]),

  // -------------------------------------------------------------------------
  // Snapshots, audit, notifications
  // -------------------------------------------------------------------------
  snapshots: defineTable({
    orgId: v.id("organizations"),
    kind: v.union(v.literal("cycle_close"), v.literal("form_finalize")),
    subjectId: v.string(),
    payload: v.any(),
    createdByUserId: v.optional(v.id("users")),
  })
    .index("by_org", ["orgId"])
    .index("by_subject", ["orgId", "subjectId"]),

  auditTrail: defineTable({
    orgId: v.id("organizations"),
    actorUserId: v.optional(v.id("users")),
    action: v.string(),
    entityKind: v.string(),
    entityId: v.string(),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_entity", ["orgId", "entityKind", "entityId"]),

  notifications: defineTable({
    orgId: v.id("organizations"),
    recipientUserId: v.id("users"),
    kind: v.string(),
    message: v.string(),
    entityKind: v.optional(v.string()),
    entityId: v.optional(v.string()),
    readAt: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_recipient", ["orgId", "recipientUserId"]),
});
