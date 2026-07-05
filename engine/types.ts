// engine/types.ts
// Single source of shared domain types for the agnostic QMS engine.
//
// HARD RULE: no standard-specific literal appears here — no standard name, no
// clause number, no format code. Standards, clauses, controls, rules, forms, and
// workflows are DATA passed in at runtime. These types describe the SHAPE of
// that data, never a specific standard.

// ---------------------------------------------------------------------------
// Rules (data-first DSL, §10)
// ---------------------------------------------------------------------------

/** Leaf comparison operators supported by the data-rule interpreter. */
export type RuleOperator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "exists"
  | "empty"
  | "in"
  | "contains";

/** A single field/operator/value comparison. `value` is ignored by exists/empty. */
export interface RuleCondition {
  field: string; // dot-path into the evaluation context, e.g. "version.status"
  op: RuleOperator;
  value?: unknown;
}

/** Boolean grouping of nested rules. Exactly one key is set per node. */
export interface RuleAll {
  all: Rule[];
}
export interface RuleAny {
  any: Rule[];
}
export interface RuleNot {
  not: Rule;
}

/** A data rule: either a grouping node or a leaf condition. */
export type Rule = RuleAll | RuleAny | RuleNot | RuleCondition;

// ---------------------------------------------------------------------------
// Controls & evaluation (§8, §9)
// ---------------------------------------------------------------------------

/** How a control is proven. calculated/external reserved (adapter, §11). */
export type ComplianceMode =
  | "manual_file"
  | "manual_status"
  | "native_form"
  | "justified_not_applicable"
  | "calculated" // reserved — needs adapter
  | "external"; // reserved — needs adapter

export type Criticality = "low" | "medium" | "high";

/** Three-level rule result plus lifecycle states (§14). */
export type EvalResult = "pass" | "warning" | "blocker" | "not_applicable" | "pending";

/** The permanent control definition (subset the engine needs to decide). */
export interface ControlDef {
  code: string;
  complianceMode: ComplianceMode;
  criticality: Criticality;
  blocksClosure: boolean;
  allowsNotApplicable: boolean;
  allowsJustification: boolean;
  /** Data rule; evaluated against the context when present. */
  evaluationRule?: Rule;
  /** Escape hatch: name of a registered code rule (§10). */
  ruleFunctionName?: string;
}

/** Inputs gathered for one evaluation of a control (per cycle). */
export interface EvaluationInput {
  /** Accepted evidence artifacts backing this evaluation. */
  acceptedEvidenceCount?: number;
  /** User declared it done (manual_status). */
  declaredDone?: boolean;
  /** User declared it not-applicable. */
  declaredNotApplicable?: boolean;
  /** A finalized native-form snapshot exists (native_form). */
  finalizedFormCount?: number;
  /** Justification text, if provided. */
  justification?: string;
  /** Approver user id, if an approval was recorded. */
  approvedByUserId?: string;
  /** Arbitrary context the data rule / code rule reads from. */
  context?: Record<string, unknown>;
}

export interface EvaluationOutcome {
  result: EvalResult;
  /** Machine-readable reason code for UI/debugging. Never standard-specific. */
  reason: string;
}

/** A registered code rule: pure predicate over an evaluation context. */
export type RuleFunction = (context: Record<string, unknown>) => boolean;

// ---------------------------------------------------------------------------
// Cycle workflow (§16)
// ---------------------------------------------------------------------------

export interface WorkflowState {
  key: string;
  label: string;
  order: number;
}

export interface WorkflowTransition {
  from: string;
  to: string;
  allowedRoles: string[];
  requiresReason: boolean;
  /** If set, controls at/above this criticality block the transition when failing. */
  blockingControlCriticality?: Criticality;
}

export interface WorkflowConfig {
  states: WorkflowState[];
  transitions: WorkflowTransition[];
}

export interface TransitionRequest {
  to: string;
  role: string;
  reason?: string;
}

export interface TransitionResult {
  ok: boolean;
  nextState?: string;
  violations: string[];
}

/** One control evaluation as seen by the closure guard / cycle summary. */
export interface ControlEvaluationSummary {
  controlCode: string;
  result: EvalResult;
  criticality: Criticality;
  blocksClosure: boolean;
}

// ---------------------------------------------------------------------------
// Document lifecycle (§7)
// ---------------------------------------------------------------------------

export type DocStatus =
  | "draft"
  | "under_review"
  | "changes_requested"
  | "approved"
  | "effective"
  | "under_revision"
  | "superseded"
  | "obsolete"
  | "withdrawn"
  | "archived";

export interface DocVersionActors {
  preparerUserId?: string;
  reviewerUserId?: string;
  approverUserId?: string;
}

// ---------------------------------------------------------------------------
// Requirements & applicability (§6)
// ---------------------------------------------------------------------------

/** Flat requirement row as imported (generic shape). */
export interface RequirementNode {
  id: string;
  number: string;
  title: string;
  parentId?: string | null;
  order: number;
}

/** Requirement with resolved children (nested tree). */
export interface RequirementTreeNode extends RequirementNode {
  children: RequirementTreeNode[];
}

export type ApplicabilityDecision =
  | "applicable"
  | "not_applicable"
  | "partial"
  | "selected_scope"
  | "replaced";

export type ScopeKind = "org" | "line" | "process";

export interface ApplicabilityRecord {
  requirementId: string;
  scopeKind: ScopeKind;
  scopeId?: string | null; // null => org-wide
  decision: ApplicabilityDecision;
  justification?: string;
  approvedByUserId?: string;
  decidedAt?: number;
  reviewDate?: number;
  replacedByRequirementId?: string;
}

/** The scope we are resolving applicability/coverage for. */
export interface ResolveScope {
  processId?: string;
  lineId?: string;
}

// ---------------------------------------------------------------------------
// Coverage & readiness (§14)
// ---------------------------------------------------------------------------

export type CoverageStatus =
  | "covered"
  | "partially_covered"
  | "uncovered"
  | "not_applicable"
  | "needs_review"
  | "stale_evidence"
  | "blocked_by_overdue_action";

export type DocLinkType =
  | "covers"
  | "partially_covers"
  | "supports"
  | "evidences"
  | "verifies"
  | "monitors"
  | "replaces"
  | "justifies_na";

/** A document link as the coverage engine sees it. */
export interface CoverageDocLink {
  linkType: DocLinkType;
  /** Effective/approved official version present? */
  isEffective: boolean;
}

/** Evidence as the coverage engine sees it. */
export interface CoverageEvidence {
  status:
    | "pending"
    | "submitted"
    | "accepted"
    | "rejected"
    | "replaced"
    | "withdrawn"
    | "expired";
  /** Retention/expiry epoch ms; compared against `now` for staleness. */
  retentionUntil?: number;
}

export interface CoverageInput {
  applicable: boolean;
  docLinks: CoverageDocLink[];
  evidence: CoverageEvidence[];
  /** Recurring evidence expected (so absence/expiry => stale). */
  recurrenceExpected?: boolean;
  /** Count of overdue actions attached to this requirement. */
  overdueActionCount?: number;
  now?: number;
}

export type ReadinessLevel = "pass" | "warning" | "blocker" | "not_applicable";

export interface ReadinessSummary {
  level: ReadinessLevel;
  counts: Record<CoverageStatus, number>;
  total: number;
  applicableTotal: number;
}

// ---------------------------------------------------------------------------
// Visibility (§17)
// ---------------------------------------------------------------------------

export type Role = "manager" | "user" | "external";

export interface AccessSubject {
  role: Role;
  userId: string;
  lineId?: string | null;
  /** Processes this user is scoped to. */
  processIds: string[];
}

export interface AccessObject {
  processId?: string | null;
  lineId?: string | null;
  shared: boolean;
  /** Is this a published/official artifact (effective doc, closed cycle)? */
  published: boolean;
  /** Owner/preparer, for "cannot approve own" style checks upstream. */
  ownerUserId?: string | null;
}

// ---------------------------------------------------------------------------
// Forms (§12)
// ---------------------------------------------------------------------------

export type FormFieldType = "text" | "number" | "date" | "checkbox" | "dropdown" | "table";

export interface FormFieldDef {
  key: string;
  type: FormFieldType;
  label: string;
  required?: boolean;
  /** Allowed values for dropdown. */
  options?: string[];
  /** Column defs for table fields. */
  columns?: FormFieldDef[];
}

export interface FormSchema {
  fields: FormFieldDef[];
}

export interface FormValidationError {
  field: string;
  message: string;
}

export interface FormValidationResult {
  valid: boolean;
  errors: FormValidationError[];
}
