const specAttempts = new Map<string, number>();

/**
 * Tracks worker launches per spec in the launcher (`onWorkerStart`) and returns true
 * when this attempt is the final retry allowed by `specFileRetries`.
 */
export function isLastSpecRetry(specs: string[], maxRetries: number): boolean {
  if (maxRetries <= 0 || specs.length === 0) return false;
  const key = specs.join(",");
  const attempt = specAttempts.get(key) ?? 0;
  specAttempts.set(key, attempt + 1);
  return attempt >= maxRetries;
}
