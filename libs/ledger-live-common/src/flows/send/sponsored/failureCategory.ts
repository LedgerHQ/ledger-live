// A refusal's message can name the user's country, so only these plain fields are logged.
export function failureCategory(error: unknown): {
  errorName: string;
  status?: number;
  rule?: string;
  resCode?: string | number;
} {
  const { status, rule, resCode } = (error ?? {}) as Record<string, unknown>;
  return {
    errorName: error instanceof Error ? error.name : typeof error,
    ...(typeof status === "number" ? { status } : {}),
    ...(typeof rule === "string" ? { rule } : {}),
    ...(typeof resCode === "string" || typeof resCode === "number" ? { resCode } : {}),
  };
}
