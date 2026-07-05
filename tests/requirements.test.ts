import { describe, it, expect } from "vitest";
import { buildTree, flattenTree, rollup } from "../engine/requirements/tree.js";
import {
  resolveApplicability,
  isDecisionComplete,
} from "../engine/requirements/applicability.js";
import { diffPacks } from "../engine/requirements/migration.js";
import type { RequirementNode, ApplicabilityRecord } from "../engine/types.js";

const flat: RequirementNode[] = [
  { id: "r7", number: "7", title: "Support", parentId: null, order: 1 },
  { id: "r75", number: "7.5", title: "Docs", parentId: "r7", order: 1 },
  { id: "r751", number: "7.5.1", title: "General", parentId: "r75", order: 1 },
  { id: "r8", number: "8", title: "Operation", parentId: null, order: 2 },
];

describe("tree", () => {
  it("builds nested hierarchy", () => {
    const tree = buildTree(flat);
    expect(tree.map((n) => n.id)).toEqual(["r7", "r8"]);
    expect(tree[0]!.children[0]!.id).toBe("r75");
    expect(tree[0]!.children[0]!.children[0]!.id).toBe("r751");
  });
  it("flattens depth-first", () => {
    expect(flattenTree(buildTree(flat)).map((n) => n.id)).toEqual([
      "r7",
      "r75",
      "r751",
      "r8",
    ]);
  });
  it("rollup sums subtree metric", () => {
    const tree = buildTree(flat);
    expect(rollup(tree[0]!, () => 1)).toBe(3); // r7 + r75 + r751
  });
  it("breaks circular parent refs without hanging", () => {
    const cyclic: RequirementNode[] = [
      { id: "a", number: "1", title: "A", parentId: "b", order: 1 },
      { id: "b", number: "2", title: "B", parentId: "a", order: 1 },
    ];
    const tree = buildTree(cyclic);
    expect(flattenTree(tree).length).toBe(2);
  });
});

describe("applicability", () => {
  it("defaults to applicable + counts when no record", () => {
    const r = resolveApplicability("r1", [], {});
    expect(r.decision).toBe("applicable");
    expect(r.counts).toBe(true);
  });
  it("incomplete not_applicable does not count", () => {
    const rec: ApplicabilityRecord = {
      requirementId: "r1",
      scopeKind: "org",
      decision: "not_applicable",
    };
    const r = resolveApplicability("r1", [rec], {});
    expect(r.incomplete).toBe(true);
    expect(r.counts).toBe(false);
  });
  it("complete not_applicable counts=false but complete", () => {
    const rec: ApplicabilityRecord = {
      requirementId: "r1",
      scopeKind: "org",
      decision: "not_applicable",
      justification: "outsourced",
      approvedByUserId: "u1",
      decidedAt: 1,
      reviewDate: 2,
    };
    const r = resolveApplicability("r1", [rec], {});
    expect(r.incomplete).toBe(false);
    expect(r.counts).toBe(false);
  });
  it("most specific scope wins (process over org)", () => {
    const recs: ApplicabilityRecord[] = [
      { requirementId: "r1", scopeKind: "org", decision: "applicable" },
      {
        requirementId: "r1",
        scopeKind: "process",
        scopeId: "p1",
        decision: "not_applicable",
        justification: "x",
        approvedByUserId: "u",
        decidedAt: 1,
        reviewDate: 2,
      },
    ];
    expect(resolveApplicability("r1", recs, { processId: "p1" }).decision).toBe(
      "not_applicable",
    );
    expect(resolveApplicability("r1", recs, { processId: "other" }).decision).toBe(
      "applicable",
    );
  });
  it("isDecisionComplete short-circuits for applicable", () => {
    expect(
      isDecisionComplete({ requirementId: "r", scopeKind: "org", decision: "applicable" }),
    ).toBe(true);
  });
});

describe("migration diff", () => {
  it("classifies added/removed/retitled/unchanged", () => {
    const oldReqs: RequirementNode[] = [
      { id: "o1", number: "4", title: "Context", parentId: null, order: 1 },
      { id: "o2", number: "5", title: "Old Leadership", parentId: null, order: 2 },
      { id: "o3", number: "9", title: "Gone", parentId: null, order: 3 },
    ];
    const newReqs: RequirementNode[] = [
      { id: "n1", number: "4", title: "Context", parentId: null, order: 1 },
      { id: "n2", number: "5", title: "New Leadership", parentId: null, order: 2 },
      { id: "n3", number: "10", title: "Improvement", parentId: null, order: 3 },
    ];
    const d = diffPacks(oldReqs, newReqs);
    expect(d.unchangedCount).toBe(1);
    expect(d.retitledCount).toBe(1);
    expect(d.removedCount).toBe(1);
    expect(d.addedCount).toBe(1);
  });
});
