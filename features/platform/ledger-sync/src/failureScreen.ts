import type { KeyRingFailureReason } from "@features/platform-key-ring";

/** The error screens of Ledger Sync a failed key ring device call can lead to. */
export type LedgerSyncFailureScreen =
  | "already-secured-same-seed"
  | "already-secured-other-seed"
  | "unbacked"
  | "key-error"
  | "generic";

/**
 * The error screen of Ledger Sync for the reason a key ring device call failed. Each app shows
 * the screens it has: a screen it lacks falls back to its generic error.
 *
 * @example
 * ```ts
 * if (ledgerSyncFailureScreen(jobState.reason) === "unbacked") showUnbackedError();
 * ```
 */
export function ledgerSyncFailureScreen(reason: KeyRingFailureReason): LedgerSyncFailureScreen {
  switch (reason) {
    case "already-member":
      return "already-secured-same-seed";
    case "member-of-other-tree":
      return "already-secured-other-seed";
    case "no-tree-for-seed":
      return "unbacked";
    case "not-allowed":
      return "key-error";
    case "device-unsupported":
    case "unknown":
      return "generic";
  }
}
