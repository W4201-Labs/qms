import { describe, it, expect } from "vitest";
import { applyTransition } from "../engine/cycles/workflow.js";
import { checkClosure } from "../engine/cycles/closureGuards.js";
import { evaluateCycle } from "../engine/cycles/evaluateCycle.js";
import type {
  WorkflowConfig,
  ControlEvaluationSummary,
} from "../engine/types.js";
import defaultWorkflow from "../seeds/workflow.default.json" assert { type: "json" };

const wf = defaultWorkflow as unknown as WorkflowConfig;

describe("applyTransition", () => {
  it("allows valid transition with permitted role", () => {
    const r = applyTransition(wf, "open", { to: "in_progress", role: "user" });
    expect(r.ok).toBe(true);
    expect(r.nextState).toBe("in_progress");
  });
  it("rejects unknown target state", () => {
    expect(applyTransition(wf, "open", { to: "nope", role: "manager" }).violations).toContain(
      "unknown_target_state",
    );
  });
  it("rejects transition not in config", () => {
    expect(applyTransition(wf, "open", { to: "closed", role: "manager" }).violations).toContain(
      "transition_not_allowed",
    );
  });
  it("rejects role not permitted", () => {
    expect(applyTransition(wf, "in_progress", { to: "closed", role: "user" }).violations).toContain(
      "role_not_permitted",
    );
  });
  it("requires reason on reopen", () => {
    expect(
      applyTransition(wf, "closed", { to: "in_progress", role: "manager" }).violations,
    ).toContain("reason_required");
    expect(
      applyTransition(wf, "closed", { to: "in_progress", role: "manager", reason: "audit again" }).ok,
    ).toBe(true);
  });
});

describe("checkClosure", () => {
  const closeTransition = { blockingControlCriticality: "high" as const };
  const evals: ControlEvaluationSummary[] = [
    { controlCode: "A", result: "pass", criticality: "high", blocksClosure: true },
    { controlCode: "B", result: "warning", criticality: "low", blocksClosure: true },
  ];

  it("no threshold => never blocks", () => {
    expect(checkClosure({}, evals).blocked).toBe(false);
  });
  it("blocks on failing high blocking control", () => {
    const bad: ControlEvaluationSummary[] = [
      { controlCode: "A", result: "blocker", criticality: "high", blocksClosure: true },
    ];
    const r = checkClosure(closeTransition, bad);
    expect(r.blocked).toBe(true);
    expect(r.blockers).toContain("A");
  });
  it("ignores low-criticality blocking control below threshold", () => {
    expect(checkClosure(closeTransition, evals).blocked).toBe(false);
  });
  it("reports pending controls advisory", () => {
    const p: ControlEvaluationSummary[] = [
      { controlCode: "P", result: "pending", criticality: "low", blocksClosure: false },
    ];
    expect(checkClosure(closeTransition, p).pending).toContain("P");
  });
});

describe("evaluateCycle", () => {
  it("summarises counts and worst outcome", () => {
    const evals: ControlEvaluationSummary[] = [
      { controlCode: "A", result: "pass", criticality: "low", blocksClosure: false },
      { controlCode: "B", result: "warning", criticality: "low", blocksClosure: false },
      { controlCode: "C", result: "blocker", criticality: "high", blocksClosure: true },
    ];
    const s = evaluateCycle(evals);
    expect(s.total).toBe(3);
    expect(s.counts.pass).toBe(1);
    expect(s.overall).toBe("blocker");
  });
});
