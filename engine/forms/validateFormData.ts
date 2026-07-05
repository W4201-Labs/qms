// engine/forms/validateFormData.ts
// Validate native-form values against a builder schema (§12). Pure: the schema
// is data (field defs), so a new form = no code. Returns explicit errors, never
// throws for normal invalid input. No standard literals.

import type {
  FormSchema,
  FormFieldDef,
  FormValidationError,
  FormValidationResult,
} from "../types.js";

function isBlank(value: unknown): boolean {
  return value == null || (typeof value === "string" && value.trim() === "");
}

function validateField(
  field: FormFieldDef,
  value: unknown,
  errors: FormValidationError[],
): void {
  if (field.required && isBlank(value)) {
    errors.push({ field: field.key, message: "required" });
    return;
  }
  if (isBlank(value)) return; // optional & empty => ok

  switch (field.type) {
    case "number":
      if (typeof value !== "number" || Number.isNaN(value)) {
        errors.push({ field: field.key, message: "not_a_number" });
      }
      break;
    case "checkbox":
      if (typeof value !== "boolean") {
        errors.push({ field: field.key, message: "not_a_boolean" });
      }
      break;
    case "date":
      // Accept epoch ms or a date string parseable by Date.parse.
      if (
        !(typeof value === "number" && Number.isFinite(value)) &&
        !(typeof value === "string" && !Number.isNaN(Date.parse(value)))
      ) {
        errors.push({ field: field.key, message: "invalid_date" });
      }
      break;
    case "dropdown":
      if (!field.options || !field.options.includes(String(value))) {
        errors.push({ field: field.key, message: "invalid_option" });
      }
      break;
    case "table": {
      if (!Array.isArray(value)) {
        errors.push({ field: field.key, message: "not_a_table" });
        break;
      }
      const cols = field.columns ?? [];
      value.forEach((row, i) => {
        for (const col of cols) {
          const cell = (row as Record<string, unknown>)?.[col.key];
          const rowErrors: FormValidationError[] = [];
          validateField(col, cell, rowErrors);
          for (const e of rowErrors) {
            errors.push({ field: `${field.key}[${i}].${e.field}`, message: e.message });
          }
        }
      });
      break;
    }
    case "text":
      if (typeof value !== "string") {
        errors.push({ field: field.key, message: "not_a_string" });
      }
      break;
  }
}

export function validateFormData(
  schema: FormSchema,
  data: Record<string, unknown>,
): FormValidationResult {
  const errors: FormValidationError[] = [];
  for (const field of schema.fields) {
    validateField(field, data[field.key], errors);
  }
  return { valid: errors.length === 0, errors };
}
