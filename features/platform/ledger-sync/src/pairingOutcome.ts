import { classifyKeyRingError } from "@features/platform-key-ring";

/** What a failed QR code pairing asks the app to do. Each app shows its own screen for it. */
export type LedgerSyncPairingOutcome =
  /** The digits typed on one side do not match the other side. */
  | "invalid-code"
  /** The pairing broke: start it again with a new QR code. */
  | "retry-qr"
  /** This seed has no key tree to join. */
  | "unbacked"
  /** This instance is a member of the key tree already. */
  | "already-member";

/**
 * The outcome of a pairing failure, or undefined for a failure that asks nothing of the app.
 *
 * @example
 * ```ts
 * if (ledgerSyncPairingOutcome(error) === "unbacked") showUnbackedError();
 * ```
 */
export function ledgerSyncPairingOutcome(error: unknown): LedgerSyncPairingOutcome | undefined {
  switch (classifyKeyRingError(error)) {
    case "pairing-invalid-code":
      return "invalid-code";
    case "pairing-protocol":
      return "retry-qr";
    case "no-tree-for-seed":
      return "unbacked";
    case "already-member":
      return "already-member";
    default:
      return undefined;
  }
}
