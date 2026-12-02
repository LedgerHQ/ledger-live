import type { MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import type { App18Identity } from "../state/identity";

/**
 * `pending`: the member credentials were generated but the trustchain was not created yet.
 * `unverified`: a complete identity that still needs an SDK restore to prove the member can
 * decrypt the current App-18 stream.
 */
export type RecoveredApp18Identity =
  | { readonly status: "pending"; readonly memberCredentials: MemberCredentials }
  | { readonly status: "unverified"; readonly identity: App18Identity };

/**
 * Holds the member private key and the application encryption key: keep them encrypted at rest,
 * out of dumps and out of Ledger Sync.
 */
export interface IdentityStorePort {
  /**
   * Resolves to undefined only when nothing was ever saved. Rejects when the record cannot be
   * read (locked or corrupt), so a caller never generates new credentials over an identity it
   * cannot see.
   */
  load(): Promise<RecoveredApp18Identity | undefined>;
  savePending(memberCredentials: MemberCredentials): Promise<void>;
  saveComplete(identity: App18Identity): Promise<void>;
  clear(): Promise<void>;
}
