// engine/controls/ruleInterpreter.ts
// Pure data-rule interpreter (§10). Evaluates a Rule against a plain context.
// No framework, no standard literals. Deterministic. Never throws for normal
// business data — malformed rules resolve to `false`.

import type { Rule, RuleCondition, RuleOperator } from "../types.js";

/** Read a dot-path (e.g. "version.status") out of a nested object. */
export function readPath(context: unknown, path: string): unknown {
  if (path === "") return context;
  const parts = path.split(".");
  let current: unknown = context;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value as object).length === 0;
  return false;
}

/** Numeric comparison helper; returns undefined when either side is non-numeric. */
function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  // Arrays compare by length (e.g. "snapshots" gte 1).
  if (Array.isArray(value)) return value.length;
  return undefined;
}

function evalCondition(cond: RuleCondition, context: unknown): boolean {
  const actual = readPath(context, cond.field);
  const op: RuleOperator = cond.op;

  switch (op) {
    case "exists":
      return actual !== undefined && actual !== null;
    case "empty":
      return isEmpty(actual);
    case "eq":
      return actual === cond.value;
    case "neq":
      return actual !== cond.value;
    case "in":
      return Array.isArray(cond.value) && cond.value.includes(actual as never);
    case "contains": {
      if (Array.isArray(actual)) return actual.includes(cond.value as never);
      if (typeof actual === "string") return actual.includes(String(cond.value));
      return false;
    }
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const a = asNumber(actual);
      const b = asNumber(cond.value);
      if (a === undefined || b === undefined) return false;
      if (op === "gt") return a > b;
      if (op === "gte") return a >= b;
      if (op === "lt") return a < b;
      return a <= b;
    }
    default:
      return false;
  }
}

function isCondition(rule: Rule): rule is RuleCondition {
  return typeof (rule as RuleCondition).field === "string";
}

/**
 * Evaluate a data rule against a context object.
 * Empty `all` => true (vacuously); empty `any` => false. Unknown nodes => false.
 */
export function evaluateRule(rule: Rule, context: unknown): boolean {
  if (rule == null || typeof rule !== "object") return false;

  if ("all" in rule) {
    return rule.all.every((r) => evaluateRule(r, context));
  }
  if ("any" in rule) {
    return rule.any.some((r) => evaluateRule(r, context));
  }
  if ("not" in rule) {
    return !evaluateRule(rule.not, context);
  }
  if (isCondition(rule)) {
    return evalCondition(rule, context);
  }
  return false;
}
