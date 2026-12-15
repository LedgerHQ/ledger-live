import type { MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import type { App18Identity } from "@domain/entity-agent-intent-identity";

export type RecoveredApp18Identity =
  | { readonly status: "pending"; readonly memberCredentials: MemberCredentials }
  | { readonly status: "unverified"; readonly identity: App18Identity };

export interface IdentityStorePort {
  /** Locked: `IdentityStoreLockedError`; unusable: `IdentityStoreCorruptError`. */
  load(): Promise<RecoveredApp18Identity | undefined>;
  /** Rejects with `IdentityStoreConflictError` when a record is stored: clear it first. */
  savePending(memberCredentials: MemberCredentials): Promise<void>;
  /** Rejects with `App18IdentityStaleError` unless the store still holds these credentials. */
  saveComplete(identity: App18Identity): Promise<void>;
  /**
   * Clears only the record the caller read: these credentials, or the unreadable record
   * (`"corrupt"`). Rejects with `App18IdentityStaleError` when another record replaced it.
   */
  clear(expected: MemberCredentials | "corrupt"): Promise<void>;
}
