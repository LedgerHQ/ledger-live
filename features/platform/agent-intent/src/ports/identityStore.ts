import type { MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import type { App18Identity } from "@domain/entity-agent-intent-identity";

/**
 * `pending`: credentials generated for the device step. The device may already have added them to
 * the trustchain before the app stopped, so they are reused, never replaced.
 * `unverified`: a complete identity that still needs an SDK restore to prove the member can
 * decrypt the current App-18 stream.
 */
export type RecoveredApp18Identity =
  | { readonly status: "pending"; readonly memberCredentials: MemberCredentials }
  | { readonly status: "unverified"; readonly identity: App18Identity };

/**
 * Holds the member private key and the application encryption key: keep them encrypted at rest
 * where the app can, out of dumps and out of Ledger Sync.
 */
export interface IdentityStorePort {
  /**
   * Resolves to undefined when no record is stored (never saved, or cleared). Rejects with
   * `IdentityStoreLockedError` while the record cannot be read yet, and with
   * `IdentityStoreCorruptError` when it is unusable.
   */
  load(): Promise<RecoveredApp18Identity | undefined>;
  /** Rejects with `IdentityStoreConflictError` when a record is stored: clear it first. */
  savePending(memberCredentials: MemberCredentials): Promise<void>;
  saveComplete(identity: App18Identity): Promise<void>;
  clear(): Promise<void>;
}
