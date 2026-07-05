import { describe, it, expect } from "vitest";
import { evaluateRule, readPath } from "../engine/controls/ruleInterpreter.js";
import type { Rule } from "../engine/types.js";

describe("readPath", () => {
  it("reads nested dot paths", () => {
    expect(readPath({ a: { b: { c: 1 } } }, "a.b.c")).toBe(1);
  });
  it("returns undefined for missing paths", () => {
    expect(readPath({ a: 1 }, "a.b.c")).toBeUndefined();
    expect(readPath(null, "a")).toBeUndefined();
  });
});

describe("evaluateRule operators", () => {
  const ctx = { status: "finalized", snapshots: [1, 2], count: 3, note: "", tags: ["x"] };

  it("eq / neq", () => {
    expect(evaluateRule({ field: "status", op: "eq", value: "finalized" }, ctx)).toBe(true);
    expect(evaluateRule({ field: "status", op: "neq", value: "draft" }, ctx)).toBe(true);
  });
  it("gte/lte/gt/lt with numbers and array length", () => {
    expect(evaluateRule({ field: "snapshots", op: "gte", value: 1 }, ctx)).toBe(true);
    expect(evaluateRule({ field: "count", op: "lte", value: 3 }, ctx)).toBe(true);
    expect(evaluateRule({ field: "count", op: "gt", value: 3 }, ctx)).toBe(false);
    expect(evaluateRule({ field: "count", op: "lt", value: 4 }, ctx)).toBe(true);
  });
  it("exists / empty", () => {
    expect(evaluateRule({ field: "status", op: "exists" }, ctx)).toBe(true);
    expect(evaluateRule({ field: "missing", op: "exists" }, ctx)).toBe(false);
    expect(evaluateRule({ field: "note", op: "empty" }, ctx)).toBe(true);
    expect(evaluateRule({ field: "tags", op: "empty" }, ctx)).toBe(false);
  });
  it("in / contains", () => {
    expect(evaluateRule({ field: "status", op: "in", value: ["draft", "finalized"] }, ctx)).toBe(true);
    expect(evaluateRule({ field: "tags", op: "contains", value: "x" }, ctx)).toBe(true);
  });
  it("non-numeric gte => false, not throw", () => {
    expect(evaluateRule({ field: "status", op: "gte", value: 1 }, ctx)).toBe(false);
  });
});

describe("evaluateRule grouping", () => {
  const ctx = { status: "finalized", snapshots: [1] };
  const rule: Rule = {
    all: [
      { field: "status", op: "eq", value: "finalized" },
      { field: "snapshots", op: "gte", value: 1 },
    ],
  };
  it("all requires every child", () => {
    expect(evaluateRule(rule, ctx)).toBe(true);
    expect(evaluateRule(rule, { status: "draft", snapshots: [1] })).toBe(false);
  });
  it("any requires one child", () => {
    expect(evaluateRule({ any: [{ field: "status", op: "eq", value: "x" }, { field: "snapshots", op: "gte", value: 1 }] }, ctx)).toBe(true);
  });
  it("not negates", () => {
    expect(evaluateRule({ not: { field: "status", op: "eq", value: "draft" } }, ctx)).toBe(true);
  });
  it("empty all => true, empty any => false", () => {
    expect(evaluateRule({ all: [] }, ctx)).toBe(true);
    expect(evaluateRule({ any: [] }, ctx)).toBe(false);
  });
  it("malformed rule => false", () => {
    expect(evaluateRule({} as Rule, ctx)).toBe(false);
    expect(evaluateRule(null as unknown as Rule, ctx)).toBe(false);
  });
});
