import { describe, it, expect, beforeEach } from "vitest";
import { evaluateControl } from "../engine/controls/evaluateControl.js";
import {
  registerRuleFunction,
  _resetRuleFunctions,
} from "../engine/controls/ruleFunctions/index.js";
import type { ControlDef } from "../engine/types.js";

const base: ControlDef = {
  code: "C1",
  complianceMode: "manual_file",
  criticality: "high",
  blocksClosure: true,
  allowsNotApplicable: false,
  allowsJustification: false,
};

describe("evaluateControl — modes", () => {
  it("manual_file passes with accepted evidence, else pending", () => {
    expect(evaluateControl(base, { acceptedEvidenceCount: 1 }).result).toBe("pass");
    expect(evaluateControl(base, { acceptedEvidenceCount: 0 }).result).toBe("pending");
  });
  it("manual_status needs declaration", () => {
    const c: ControlDef = { ...base, complianceMode: "manual_status" };
    expect(evaluateControl(c, {}).result).toBe("pending");
    expect(evaluateControl(c, { declaredDone: true }).result).toBe("pass");
  });
  it("native_form needs finalized form", () => {
    const c: ControlDef = { ...base, complianceMode: "native_form" };
    expect(evaluateControl(c, {}).result).toBe("pending");
    expect(evaluateControl(c, { finalizedFormCount: 1 }).result).toBe("pass");
  });
});

describe("evaluateControl — not applicable", () => {
  it("na not allowed => fails", () => {
    expect(evaluateControl(base, { declaredNotApplicable: true }).result).toBe("blocker");
  });
  it("justified_not_applicable requires justification", () => {
    const c: ControlDef = {
      ...base,
      complianceMode: "justified_not_applicable",
      allowsNotApplicable: true,
    };
    expect(evaluateControl(c, { declaredNotApplicable: true }).result).toBe("pending");
    expect(
      evaluateControl(c, { declaredNotApplicable: true, justification: "n/a here" }).result,
    ).toBe("not_applicable");
  });
});

describe("evaluateControl — reserved modes", () => {
  it("calculated/external => pending (adapter not available)", () => {
    expect(evaluateControl({ ...base, complianceMode: "calculated" }, {}).reason).toBe(
      "adapter_not_available",
    );
    expect(evaluateControl({ ...base, complianceMode: "external" }, {}).result).toBe("pending");
  });
});

describe("evaluateControl — fail level by config", () => {
  it("high + blocksClosure => blocker; else warning", () => {
    const c: ControlDef = {
      ...base,
      evaluationRule: { field: "ok", op: "eq", value: true },
    };
    expect(evaluateControl(c, { context: { ok: false } }).result).toBe("blocker");
    const soft: ControlDef = { ...c, blocksClosure: false, criticality: "low" };
    expect(evaluateControl(soft, { context: { ok: false } }).result).toBe("warning");
  });
});

describe("evaluateControl — rule gate + code hatch", () => {
  beforeEach(() => _resetRuleFunctions());

  it("data rule must pass before mode proof counts", () => {
    const c: ControlDef = {
      ...base,
      evaluationRule: { field: "ready", op: "eq", value: true },
    };
    expect(
      evaluateControl(c, { acceptedEvidenceCount: 1, context: { ready: false } }).result,
    ).toBe("blocker");
    expect(
      evaluateControl(c, { acceptedEvidenceCount: 1, context: { ready: true } }).result,
    ).toBe("pass");
  });

  it("unregistered code rule => pending", () => {
    const c: ControlDef = { ...base, ruleFunctionName: "missingFn" };
    expect(evaluateControl(c, { acceptedEvidenceCount: 1 }).reason).toBe("rule_unresolved");
  });

  it("registered code rule gates result", () => {
    registerRuleFunction("hasTwo", (ctx) => (ctx.n as number) >= 2);
    const c: ControlDef = { ...base, ruleFunctionName: "hasTwo" };
    expect(evaluateControl(c, { acceptedEvidenceCount: 1, context: { n: 2 } }).result).toBe("pass");
    expect(evaluateControl(c, { acceptedEvidenceCount: 1, context: { n: 1 } }).result).toBe("blocker");
  });
});
