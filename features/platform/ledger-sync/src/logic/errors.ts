import {
  classifyKeyRingError,
  keyRingErrorForDisplay,
  keyRingTreeNotFoundSource,
} from "@features/platform-key-ring";
import type { LedgerSyncErrorRecoveryOptions } from "../types";

/**
 * The error an error screen shows for a Ledger Sync failure, with its existing translation: the
 * `keyRingErrorForDisplay` of `@features/platform-key-ring`, typed `Error` in and out.
 *
 * @example
 * ```tsx
 * <ErrorDisplay error={ledgerSyncErrorForDisplay(error)} onRetry={onRetry} />
 * ```
 */
export function ledgerSyncErrorForDisplay(error: Error): Error {
  const displayed = keyRingErrorForDisplay(error);
  return displayed instanceof Error ? displayed : error;
}

/**
 * True when the members recovery resets Ledger Sync for a missing key tree: a `tree-not-found`
 * error while the store still holds a key tree, under the app's `namedTreeNotFound` policy. With
 * `reset`, any such error counts; with `ignore`, only one `keyRingTreeNotFoundSource` traces to
 * the backend. Without a key tree, the instance has none to lose: the error comes from a call made
 * without one, not from the backend. Pass the policy given to `useLedgerSyncErrorRecovery`, so
 * the screen and the recovery agree.
 *
 * @example
 * ```ts
 * const isMember = useSelector(selectIsKeyRingMember);
 * if (error && !isLedgerSyncTreeGone(error, isMember, "ignore")) showAlert(error);
 * ```
 */
export function isLedgerSyncTreeGone(
  error: unknown,
  isKeyRingMember: boolean,
  namedTreeNotFound: LedgerSyncErrorRecoveryOptions["namedTreeNotFound"],
): boolean {
  if (!isKeyRingMember || classifyKeyRingError(error) !== "tree-not-found") return false;
  return namedTreeNotFound === "reset" || keyRingTreeNotFoundSource(error) === "backend";
}
