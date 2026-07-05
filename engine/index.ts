// engine/index.ts
// Public surface of the pure, standard-agnostic QMS engine.
// Nothing here (or anywhere under engine/) references a specific standard.

export * from "./types";
export { evaluateRule, readPath } from "./controls/ruleInterpreter";
export { evaluateControl } from "./controls/evaluateControl";
export {
  registerRuleFunction,
  getRuleFunction,
  hasRuleFunction,
} from "./controls/ruleFunctions/index";
export { applyTransition, findTransition } from "./cycles/workflow";
export { checkClosure } from "./cycles/closureGuards";
export { evaluateCycle } from "./cycles/evaluateCycle";
export {
  transitionDocument,
  canTransition,
  isImmutableStatus,
} from "./documents/lifecycle";
export { buildTree, flattenTree, subtreeSize, rollup } from "./requirements/tree";
export {
  resolveApplicability,
  isDecisionComplete,
} from "./requirements/applicability";
export { diffPacks } from "./requirements/migration";
export { coverageStatus } from "./readiness/coverageStatus";
export { computeReadiness } from "./readiness/readinessEngine";
export { resolveAccess } from "./visibility/resolveAccess";
export { validateFormData } from "./forms/validateFormData";
