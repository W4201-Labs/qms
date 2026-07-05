import { describe, it, expect } from "vitest";
import { validateFormData } from "../engine/forms/validateFormData.js";
import type { FormSchema } from "../engine/types.js";

const schema: FormSchema = {
  fields: [
    { key: "title", type: "text", label: "Title", required: true },
    { key: "count", type: "number", label: "Count" },
    { key: "done", type: "checkbox", label: "Done" },
    { key: "when", type: "date", label: "When" },
    { key: "grade", type: "dropdown", label: "Grade", options: ["A", "B"] },
    {
      key: "rows",
      type: "table",
      label: "Rows",
      columns: [{ key: "name", type: "text", label: "Name", required: true }],
    },
  ],
};

describe("validateFormData", () => {
  it("passes a valid record", () => {
    const r = validateFormData(schema, {
      title: "Audit",
      count: 3,
      done: true,
      when: "2026-01-01",
      grade: "A",
      rows: [{ name: "x" }],
    });
    expect(r.valid).toBe(true);
  });
  it("flags missing required", () => {
    const r = validateFormData(schema, {});
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "title" && e.message === "required")).toBe(true);
  });
  it("type-checks number/checkbox/date/dropdown", () => {
    const r = validateFormData(schema, {
      title: "x",
      count: "nope",
      done: "yes",
      when: "not-a-date",
      grade: "Z",
    });
    const fields = r.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(["count", "done", "when", "grade"]));
  });
  it("validates table rows and reports indexed paths", () => {
    const r = validateFormData(schema, { title: "x", rows: [{ name: "" }] });
    expect(r.errors.some((e) => e.field === "rows[0].name")).toBe(true);
  });
  it("accepts epoch-ms dates", () => {
    const r = validateFormData(schema, { title: "x", when: 1735689600000 });
    expect(r.errors.some((e) => e.field === "when")).toBe(false);
  });
});
