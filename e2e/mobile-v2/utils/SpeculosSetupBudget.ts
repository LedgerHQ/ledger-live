import { waitForSpeculosReady } from "@ledgerhq/live-e2e-shared/speculosCI";

// Setup must end before the Mocha (see wdio conf) timeout, or a setup still running after
// the test has timed out keeps allocating devices that teardown has released.
const SETUP_BUDGET_MS = 360_000 - 120_000;
const MIN_ATTEMPT_MS = 30_000;
const SPECULOS_READY_TIMEOUT_MS = 150_000;

export const setupDeadline = (): number => Date.now() + SETUP_BUDGET_MS;

/** Throws unless enough of the budget is left to start another attempt or allocate a device. */
export function assertBudgetLeft(deadline: number): void {
  const remainingMs = deadline - Date.now();
  if (remainingMs < MIN_ATTEMPT_MS) {
    const secondsLeft = Math.max(0, Math.floor(remainingMs / 1000));
    throw new Error(
      `Setup time budget too low: ${secondsLeft}s left, ${MIN_ATTEMPT_MS / 1000}s needed`,
    );
  }
}

/** Waits for a device to be ready, never past the budget that is left. */
export function waitForSpeculosWithinBudget(deviceId: string, deadline: number): Promise<void> {
  return waitForSpeculosReady(deviceId, {
    timeout: Math.min(SPECULOS_READY_TIMEOUT_MS, deadline - Date.now()),
  });
}
