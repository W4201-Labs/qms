import { describe, it, expect } from "vitest";
import { coverageStatus } from "../engine/readiness/coverageStatus.js";
import { computeReadiness } from "../engine/readiness/readinessEngine.js";
import type { CoverageInput } from "../engine/types.js";

const NOW = 1_000_000;

function input(over: Partial<CoverageInput> = {}): CoverageInput {
  return { applicable: true, docLinks: [], evidence: [], now: NOW, ...over };
}

describe("coverageStatus", () => {
  it("not applicable short-circuits", () => {
    expect(coverageStatus(input({ applicable: false }))).toBe("not_applicable");
  });
  it("uncovered when no links", () => {
    expect(coverageStatus(input())).toBe("uncovered");
  });
  it("covered when effective full link", () => {
    expect(
      coverageStatus(input({ docLinks: [{ linkType: "covers", isEffective: true }] })),
    ).toBe("covered");
  });
  it("needs_review when full link not yet effective", () => {
    expect(
      coverageStatus(input({ docLinks: [{ linkType: "covers", isEffective: false }] })),
    ).toBe("needs_review");
  });
  it("partially_covered with only partial links", () => {
    expect(
      coverageStatus(input({ docLinks: [{ linkType: "supports", isEffective: true }] })),
    ).toBe("partially_covered");
  });
  it("overdue action dominates", () => {
    expect(
      coverageStatus(
        input({
          docLinks: [{ linkType: "covers", isEffective: true }],
          overdueActionCount: 1,
        }),
      ),
    ).toBe("blocked_by_overdue_action");
  });
  it("stale evidence when recurrence expected and none usable", () => {
    expect(
      coverageStatus(
        input({
          docLinks: [{ linkType: "covers", isEffective: true }],
          recurrenceExpected: true,
        }),
      ),
    ).toBe("stale_evidence");
  });
  it("stale evidence when all expired", () => {
    expect(
      coverageStatus(
        input({
          docLinks: [{ linkType: "covers", isEffective: true }],
          recurrenceExpected: true,
          evidence: [{ status: "accepted", retentionUntil: NOW - 1 }],
        }),
      ),
    ).toBe("stale_evidence");
  });
  it("covered with recurrence and fresh evidence", () => {
    expect(
      coverageStatus(
        input({
          docLinks: [{ linkType: "covers", isEffective: true }],
          recurrenceExpected: true,
          evidence: [{ status: "accepted", retentionUntil: NOW + 1000 }],
        }),
      ),
    ).toBe("covered");
  });
});

describe("computeReadiness", () => {
  it("all not_applicable => not_applicable", () => {
    expect(computeReadiness(["not_applicable", "not_applicable"]).level).toBe("not_applicable");
  });
  it("all covered => pass", () => {
    expect(computeReadiness(["covered", "covered"]).level).toBe("pass");
  });
  it("any warning status => warning", () => {
    expect(computeReadiness(["covered", "uncovered"]).level).toBe("warning");
  });
  it("blocked action => blocker", () => {
    expect(computeReadiness(["covered", "blocked_by_overdue_action"]).level).toBe("blocker");
  });
  it("counts applicable total", () => {
    const s = computeReadiness(["covered", "not_applicable", "uncovered"]);
    expect(s.total).toBe(3);
    expect(s.applicableTotal).toBe(2);
  });
});
