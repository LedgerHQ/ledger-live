import { classifyKeyRingError, keyRingErrorForDisplay } from "@features/platform-key-ring";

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
 * True when the backend no longer has the key tree this instance is a member of: a
 * `tree-not-found` error while the store still holds a key tree. Without one, the instance has no
 * key tree to lose: the error comes from a call made without a key tree, not from the backend.
 *
 * @example
 * ```ts
 * const isMember = useSelector(selectIsKeyRingMember);
 * if (error && !isLedgerSyncTreeGone(error, isMember)) showAlert(error);
 * ```
 */
export function isLedgerSyncTreeGone(error: unknown, isKeyRingMember: boolean): boolean {
  return isKeyRingMember && classifyKeyRingError(error) === "tree-not-found";
}
