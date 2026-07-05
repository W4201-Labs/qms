import { describe, it, expect } from "vitest";
import { resolveAccess } from "../engine/visibility/resolveAccess.js";
import type { AccessSubject, AccessObject } from "../engine/types.js";

const obj = (over: Partial<AccessObject> = {}): AccessObject => ({
  processId: "p1",
  lineId: null,
  shared: false,
  published: false,
  ownerUserId: null,
  ...over,
});

describe("external role", () => {
  const ext: AccessSubject = { role: "external", userId: "e", processIds: [] };
  it("views published only", () => {
    expect(resolveAccess(ext, obj({ published: true }), "view").allowed).toBe(true);
    expect(resolveAccess(ext, obj({ published: false }), "view").allowed).toBe(false);
  });
  it("cannot edit/approve", () => {
    expect(resolveAccess(ext, obj({ published: true }), "edit").allowed).toBe(false);
  });
});

describe("manager role", () => {
  it("org-wide manager sees everything", () => {
    const m: AccessSubject = { role: "manager", userId: "m", processIds: [] };
    expect(resolveAccess(m, obj({ processId: "other" }), "approve").allowed).toBe(true);
  });
  it("line manager limited to line + shared", () => {
    const m: AccessSubject = { role: "manager", userId: "m", lineId: "L1", processIds: [] };
    expect(resolveAccess(m, obj({ lineId: "L1" }), "view").allowed).toBe(true);
    expect(resolveAccess(m, obj({ lineId: "L2", processId: "x" }), "view").allowed).toBe(false);
    expect(resolveAccess(m, obj({ shared: true, processId: "x" }), "view").allowed).toBe(true);
  });
});

describe("user role", () => {
  const u: AccessSubject = { role: "user", userId: "u1", processIds: ["p1"] };
  it("scoped to assigned processes", () => {
    expect(resolveAccess(u, obj({ processId: "p1" }), "edit").allowed).toBe(true);
    expect(resolveAccess(u, obj({ processId: "p9" }), "edit").allowed).toBe(false);
  });
  it("shared visible beyond scope", () => {
    expect(resolveAccess(u, obj({ processId: "p9", shared: true }), "view").allowed).toBe(true);
  });
  it("cannot approve own object", () => {
    expect(
      resolveAccess(u, obj({ processId: "p1", ownerUserId: "u1" }), "approve").reason,
    ).toBe("cannot_approve_own");
    expect(
      resolveAccess(u, obj({ processId: "p1", ownerUserId: "other" }), "approve").allowed,
    ).toBe(true);
  });
});
