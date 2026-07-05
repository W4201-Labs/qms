// engine/requirements/tree.ts
// Nested-tree helpers for requirements (§6). Numbers/titles/order only — no
// standard-specific literals. Builds a parent-pointer flat list into a tree and
// computes section rollups.

import type { RequirementNode, RequirementTreeNode } from "../types.js";

/**
 * Build a nested tree from flat requirement rows. Roots are nodes whose
 * `parentId` is null/undefined or points outside the set. Children sorted by
 * `order` then `number`. Circular references are broken (a node already placed
 * is never re-parented), so malformed data cannot infinite-loop.
 */
export function buildTree(flat: RequirementNode[]): RequirementTreeNode[] {
  const byId = new Map<string, RequirementTreeNode>();
  for (const r of flat) {
    byId.set(r.id, { ...r, children: [] });
  }

  const roots: RequirementTreeNode[] = [];
  const placed = new Set<string>();

  for (const r of flat) {
    const node = byId.get(r.id)!;
    const parent = r.parentId != null ? byId.get(r.parentId) : undefined;
    if (parent && parent.id !== node.id && !isAncestor(node, parent, byId)) {
      parent.children.push(node);
      placed.add(node.id);
    } else {
      roots.push(node);
    }
  }

  const sortRec = (nodes: RequirementTreeNode[]) => {
    nodes.sort((a, b) => a.order - b.order || a.number.localeCompare(b.number));
    for (const n of nodes) sortRec(n.children);
  };
  sortRec(roots);

  // Silence unused warning while keeping the guard set semantically clear.
  void placed;
  return roots;
}

/** Guard against cycles: would attaching `node` under `candidateParent` loop? */
function isAncestor(
  node: RequirementTreeNode,
  candidateParent: RequirementTreeNode,
  byId: Map<string, RequirementTreeNode>,
): boolean {
  let cursor: RequirementTreeNode | undefined = candidateParent;
  const seen = new Set<string>();
  while (cursor) {
    if (cursor.id === node.id) return true;
    if (seen.has(cursor.id)) return true;
    seen.add(cursor.id);
    const parentId: string | null | undefined = cursor.parentId;
    cursor = parentId != null ? byId.get(parentId) : undefined;
  }
  return false;
}

/** Flatten a tree back to a list in depth-first display order. */
export function flattenTree(nodes: RequirementTreeNode[]): RequirementTreeNode[] {
  const out: RequirementTreeNode[] = [];
  const walk = (n: RequirementTreeNode) => {
    out.push(n);
    for (const c of n.children) walk(c);
  };
  nodes.forEach(walk);
  return out;
}

/** Count all descendants (inclusive) under each subtree root. */
export function subtreeSize(node: RequirementTreeNode): number {
  return 1 + node.children.reduce((sum, c) => sum + subtreeSize(c), 0);
}

/**
 * Roll up a numeric metric (e.g. covered count) from leaves to sections.
 * `metric` returns a value per node; the rollup sums the subtree.
 */
export function rollup(
  node: RequirementTreeNode,
  metric: (n: RequirementTreeNode) => number,
): number {
  return (
    metric(node) + node.children.reduce((sum, c) => sum + rollup(c, metric), 0)
  );
}
