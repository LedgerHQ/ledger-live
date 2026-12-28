import { scrubText } from "@features/platform-observability-redaction";

/** Scrubs in place, so each error keeps its class. AsyncStorage rejects with an array of errors. */
export function scrubError(error: unknown): unknown {
  if (typeof error === "string") return scrubText(error);
  if (Array.isArray(error)) return error.map(scrubError);
  if (!(error instanceof Error)) return error;

  error.message = scrubText(error.message);
  if (error.stack) error.stack = scrubText(error.stack);
  for (const [property, value] of Object.entries(error)) {
    if (typeof value === "string") Reflect.set(error, property, scrubText(value));
  }
  return error;
}
