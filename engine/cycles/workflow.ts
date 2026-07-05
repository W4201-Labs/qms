// engine/cycles/workflow.ts
// Apply a cycle transition against a workflow config (§16). Pure: the workflow
// is data (states/transitions/roles), so orgs customise it without code. The
// engine only checks the requested transition against that config.

import type {
  WorkflowConfig,
  TransitionRequest,
  TransitionResult,
} from "../types.js";

export function applyTransition(
  workflow: WorkflowConfig,
  currentState: string,
  request: TransitionRequest,
): TransitionResult {
  const violations: string[] = [];

  const target = workflow.states.find((s) => s.key === request.to);
  if (!target) {
    return { ok: false, violations: ["unknown_target_state"] };
  }

  const transition = workflow.transitions.find(
    (t) => t.from === currentState && t.to === request.to,
  );
  if (!transition) {
    return { ok: false, violations: ["transition_not_allowed"] };
  }

  if (!transition.allowedRoles.includes(request.role)) {
    violations.push("role_not_permitted");
  }
  if (transition.requiresReason && (!request.reason || request.reason.trim() === "")) {
    violations.push("reason_required");
  }

  if (violations.length > 0) {
    return { ok: false, violations };
  }
  return { ok: true, nextState: request.to, violations: [] };
}

/** Look up the transition definition (needed by closure guards). */
export function findTransition(
  workflow: WorkflowConfig,
  from: string,
  to: string,
) {
  return workflow.transitions.find((t) => t.from === from && t.to === to);
}
