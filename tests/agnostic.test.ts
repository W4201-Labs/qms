import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const engineDir = join(dirname(fileURLToPath(import.meta.url)), "..", "engine");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith(".ts")) out.push(p);
  }
  return out;
}

// The master agnosticism test (release gate): engine/ must contain NO standard
// literal. If any of these patterns ever appear in engine source, the design has
// leaked a standard into code and this test fails the build.
const FORBIDDEN: RegExp[] = [
  /\bISO\b/,
  /\bIEC\b/,
  /\b17025\b/,
  /\b17043\b/,
  /\b9001\b/,
  /\b14001\b/,
  /\b45001\b/,
  /\bPSEA\b/,
  // Bare clause-number literals like "7.5.1" hardcoded in engine logic.
  /["'`]\d+\.\d+(\.\d+)?["'`]/,
];

describe("agnosticism guard", () => {
  const files = walk(engineDir).filter((f) => !f.endsWith(".test.ts"));

  it("scans a non-trivial engine surface", () => {
    expect(files.length).toBeGreaterThan(8);
  });

  for (const file of files) {
    it(`no standard literal in ${file.split("/engine/")[1]}`, () => {
      const src = readFileSync(file, "utf8");
      for (const pattern of FORBIDDEN) {
        const match = src.match(pattern);
        expect(match, `forbidden literal ${pattern} => "${match?.[0]}"`).toBeNull();
      }
    });
  }
});
