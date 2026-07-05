// engine/index.ts
// Public surface of the pure, standard-agnostic QMS engine.
// Nothing here (or anywhere under engine/) references a specific standard.

export * from "./types.js";
export { evaluateRule, readPath } from "./controls/ruleInterpreter.js";
export { evaluateControl } from "./controls/evaluateControl.js";
export {
  registerRuleFunction,
  getRuleFunction,
  hasRuleFunction,
} from "./controls/ruleFunctions/index.js";
export { applyTransition, findTransition } from "./cycles/workflow.js";
export { checkClosure } from "./cycles/closureGuards.js";
export { evaluateCycle } from "./cycles/evaluateCycle.js";
export {
  transitionDocument,
  canTransition,
  isImmutableStatus,
} from "./documents/lifecycle.js";
export { buildTree, flattenTree, subtreeSize, rollup } from "./requirements/tree.js";
export {
  resolveApplicability,
  isDecisionComplete,
} from "./requirements/applicability.js";
export { diffPacks } from "./requirements/migration.js";
export { coverageStatus } from "./readiness/coverageStatus.js";
export { computeReadiness } from "./readiness/readinessEngine.js";
export { resolveAccess } from "./visibility/resolveAccess.js";
export { validateFormData } from "./forms/validateFormData.js";
