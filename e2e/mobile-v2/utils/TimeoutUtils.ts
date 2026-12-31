import { sanitizeError } from "@ledgerhq/live-e2e-shared";

type WarnLogger = {
  warn: (message: string) => void;
};

/**
 * Runs an async operation with a deadline, catching rejections (including late ones after timeout)
 * and passing an `isExpired` callback so multi-step operations can stop before issuing follow-up work.
 */
export async function runWithTimeout<T>(
  operation: (isExpired: () => boolean) => Promise<T>,
  timeoutMs: number,
  label: string,
  log?: WarnLogger,
): Promise<T | undefined> {
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const safeOperation = operation(() => timedOut).catch(error => {
    log?.warn(`${label} failed: ${sanitizeError(error)}`);
    return undefined;
  });
  const timeout = new Promise<undefined>(resolve => {
    timer = setTimeout(() => {
      timedOut = true;
      log?.warn(`${label} timed out after ${timeoutMs}ms`);
      resolve(undefined);
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([safeOperation, timeout]);
    return timedOut ? undefined : result;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
