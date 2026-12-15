import type { FormField } from "../types";

export const fieldLabel = (field: FormField) => (field.required ? `${field.label} *` : field.label);

export const fieldStatus = (field: FormField) => (field.invalid ? "error" : undefined);
