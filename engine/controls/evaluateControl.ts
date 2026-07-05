// engine/controls/evaluateControl.ts
// Pure control evaluation (§8, §9). Given a control definition plus the inputs
// gathered for one cycle, return a three-level result (pass/warning/blocker)
// plus not_applicable / pending. No standard branching: behaviour is driven by
// the control's own `complianceMode`, rule, and criticality — all data.

import type {
  ControlDef,
  EvaluationInput,
  EvaluationOutcome,
  EvalResult,
} from "../types.js";
import { evaluateRule } from "./ruleInterpreter.js";
import { getRuleFunction } from "./ruleFunctions/index.js";

/** Map a failing control to blocker vs warning based on its own config. */
function failLevel(control: ControlDef): EvalResult {
  return control.blocksClosure && control.criticality === "high" ? "blocker" : "warning";
}

/**
 * Run the control's rule (data rule and/or named code rule) against the
 * evaluation context. Returns:
 *  - true / false when a rule exists,
 *  - undefined when the control declares no rule (mode-only proof).
 */
function runRule(control: ControlDef, input: EvaluationInput): boolean | undefined {
  const ctx = input.context ?? {};
  let dataResult: boolean | undefined;
  let codeResult: boolean | undefined;

  if (control.evaluationRule) {
    dataResult = evaluateRule(control.evaluationRule, ctx);
  }
  if (control.ruleFunctionName) {
    const fn = getRuleFunction(control.ruleFunctionName);
    // Unregistered named function => cannot decide => pending (undefined here,
    // handled by caller). We signal that via returning undefined below.
    codeResult = fn ? fn(ctx) : undefined;
    if (control.ruleFunctionName && !fn) return undefined;
  }

  if (dataResult === undefined && codeResult === undefined) return undefined;
  // Both present => require both (AND). Either alone => that one.
  return [dataResult, codeResult]
    .filter((r): r is boolean => r !== undefined)
    .every(Boolean);
}

export function evaluateControl(
  control: ControlDef,
  input: EvaluationInput,
): EvaluationOutcome {
  // 1. Explicit not-applicable path.
  if (input.declaredNotApplicable) {
    if (!control.allowsNotApplicable) {
      return { result: failLevel(control), reason: "na_not_allowed" };
    }
    const needsJustification =
      control.complianceMode === "justified_not_applicable" || control.allowsJustification;
    if (needsJustification && (!input.justification || input.justification.trim() === "")) {
      return { result: "pending", reason: "na_requires_justification" };
    }
    return { result: "not_applicable", reason: "declared_not_applicable" };
  }

  // 2. Reserved modes need the adapter (§11) — honest boundary, not built.
  if (control.complianceMode === "calculated" || control.complianceMode === "external") {
    return { result: "pending", reason: "adapter_not_available" };
  }

  // 3. Rule gate (shared by all internal modes). A declared rule that fails
  //    overrides mode-satisfaction. Unregistered code rule => pending.
  if (control.evaluationRule || control.ruleFunctionName) {
    const ruleOutcome = runRule(control, input);
    if (ruleOutcome === undefined) {
      return { result: "pending", reason: "rule_unresolved" };
    }
    if (ruleOutcome === false) {
      return { result: failLevel(control), reason: "rule_failed" };
    }
  }

  // 4. Mode-specific proof requirement.
  switch (control.complianceMode) {
    case "manual_file": {
      if ((input.acceptedEvidenceCount ?? 0) >= 1) {
        return { result: "pass", reason: "evidence_accepted" };
      }
      return { result: "pending", reason: "awaiting_evidence" };
    }
    case "manual_status": {
      if (!input.declaredDone) {
        return { result: "pending", reason: "awaiting_declaration" };
      }
      if (control.allowsJustification && input.justification === "") {
        return { result: "pending", reason: "awaiting_justification" };
      }
      return { result: "pass", reason: "declared_done" };
    }
    case "native_form": {
      if ((input.finalizedFormCount ?? 0) >= 1) {
        return { result: "pass", reason: "form_finalized" };
      }
      return { result: "pending", reason: "awaiting_form" };
    }
    case "justified_not_applicable": {
      // Reaching here without declaredNotApplicable => not yet decided.
      return { result: "pending", reason: "awaiting_na_decision" };
    }
    default:
      return { result: "pending", reason: "unknown_mode" };
  }
}
