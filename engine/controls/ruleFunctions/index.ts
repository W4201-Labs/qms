// engine/controls/ruleFunctions/index.ts
// Code-rule escape hatch (§10). A near-empty registry mapping a name to a pure
// predicate for logic too complex for the data-rule interpreter. Controls opt
// in via `ruleFunctionName`. Deliberately starts almost empty — data rules
// cover ~90%. Nothing here references any standard.

import type { RuleFunction } from "../../types.js";

const registry = new Map<string, RuleFunction>();

/** Register a named code rule. Throws on duplicate name (programmer error). */
export function registerRuleFunction(name: string, fn: RuleFunction): void {
  if (registry.has(name)) {
    throw new Error(`ruleFunction already registered: ${name}`);
  }
  registry.set(name, fn);
}

/** Look up a registered code rule, or undefined if absent. */
export function getRuleFunction(name: string): RuleFunction | undefined {
  return registry.get(name);
}

export function hasRuleFunction(name: string): boolean {
  return registry.has(name);
}

/** Test-only: clear the registry. */
export function _resetRuleFunctions(): void {
  registry.clear();
}
