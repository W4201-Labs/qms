import { describe, it, expect } from "vitest";
import {
  transitionDocument,
  canTransition,
  isImmutableStatus,
} from "../engine/documents/lifecycle.js";

describe("document lifecycle", () => {
  it("allows fixed forward transitions", () => {
    expect(canTransition("draft", "under_review")).toBe(true);
    expect(canTransition("under_review", "approved")).toBe(true);
    expect(canTransition("approved", "effective")).toBe(true);
  });
  it("rejects illegal jumps", () => {
    expect(canTransition("draft", "effective")).toBe(false);
    expect(transitionDocument("draft", "effective", { actors: {} }).violations).toContain(
      "transition_not_allowed",
    );
  });

  it("approve requires approver distinct from preparer", () => {
    expect(
      transitionDocument("under_review", "approved", { actors: {} }).violations,
    ).toContain("approver_required");
    expect(
      transitionDocument("under_review", "approved", {
        actors: { preparerUserId: "u1", approverUserId: "u1" },
      }).violations,
    ).toContain("preparer_equals_approver");
    expect(
      transitionDocument("under_review", "approved", {
        actors: { preparerUserId: "u1", approverUserId: "u2" },
      }).ok,
    ).toBe(true);
  });

  it("effective requires an official file", () => {
    expect(
      transitionDocument("approved", "effective", { actors: {} }).violations,
    ).toContain("official_file_required");
    expect(
      transitionDocument("approved", "effective", { actors: {}, hasOfficialFile: true }).ok,
    ).toBe(true);
  });

  it("marks immutable states", () => {
    expect(isImmutableStatus("effective")).toBe(true);
    expect(isImmutableStatus("archived")).toBe(true);
    expect(isImmutableStatus("draft")).toBe(false);
  });
});
