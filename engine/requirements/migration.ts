// engine/requirements/migration.ts
// Diff two standard-pack versions -> suggested mappings (§6.1). Minimal MVP:
// match by clause number, surface added/removed/retitled. Historical mappings
// are never overwritten by the engine — this only *suggests*. Pure, agnostic.

import type { RequirementNode } from "../types.js";

export interface MigrationEntry {
  kind: "unchanged" | "retitled" | "added" | "removed";
  number: string;
  oldId?: string;
  newId?: string;
  oldTitle?: string;
  newTitle?: string;
}

export interface MigrationDiff {
  entries: MigrationEntry[];
  addedCount: number;
  removedCount: number;
  retitledCount: number;
  unchangedCount: number;
}

/**
 * Compare an old pack's requirements to a new pack's requirements, keyed by
 * clause `number`. Same number + same title => unchanged; same number +
 * different title => retitled (mapping pins to old); number only in new =>
 * added; number only in old => removed.
 */
export function diffPacks(
  oldReqs: RequirementNode[],
  newReqs: RequirementNode[],
): MigrationDiff {
  const oldByNumber = new Map(oldReqs.map((r) => [r.number, r]));
  const newByNumber = new Map(newReqs.map((r) => [r.number, r]));
  const entries: MigrationEntry[] = [];

  for (const [number, oldReq] of oldByNumber) {
    const newReq = newByNumber.get(number);
    if (!newReq) {
      entries.push({ kind: "removed", number, oldId: oldReq.id, oldTitle: oldReq.title });
    } else if (oldReq.title !== newReq.title) {
      entries.push({
        kind: "retitled",
        number,
        oldId: oldReq.id,
        newId: newReq.id,
        oldTitle: oldReq.title,
        newTitle: newReq.title,
      });
    } else {
      entries.push({
        kind: "unchanged",
        number,
        oldId: oldReq.id,
        newId: newReq.id,
        oldTitle: oldReq.title,
        newTitle: newReq.title,
      });
    }
  }

  for (const [number, newReq] of newByNumber) {
    if (!oldByNumber.has(number)) {
      entries.push({ kind: "added", number, newId: newReq.id, newTitle: newReq.title });
    }
  }

  entries.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));

  return {
    entries,
    addedCount: entries.filter((e) => e.kind === "added").length,
    removedCount: entries.filter((e) => e.kind === "removed").length,
    retitledCount: entries.filter((e) => e.kind === "retitled").length,
    unchangedCount: entries.filter((e) => e.kind === "unchanged").length,
  };
}
