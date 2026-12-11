const MINUTE = 60 * 1000;
const BASE_WAIT = 0.5 * MINUTE;
const MAX_WAIT = 120 * MINUTE;
const FACTOR = 1.3;

/** Exponential backoff of failed imports, kept in memory: a restart retries at once. */
export function createImportBackoff(now: () => number = Date.now) {
  const failures = new Map<string, { attempts: number; at: number }>();
  return {
    isDue(key: string): boolean {
      const failure = failures.get(key);
      if (!failure) return true;
      const wait = Math.min(BASE_WAIT * Math.pow(FACTOR, failure.attempts - 1), MAX_WAIT);
      return now() - failure.at > wait;
    },
    failed(key: string): void {
      failures.set(key, { attempts: (failures.get(key)?.attempts ?? 0) + 1, at: now() });
    },
    succeeded(key: string): void {
      failures.delete(key);
    },
  };
}

export type ImportBackoff = ReturnType<typeof createImportBackoff>;
