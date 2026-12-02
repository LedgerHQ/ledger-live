import type { MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";

export type App18Identity = {
  readonly memberCredentials: MemberCredentials;
  readonly trustchain: Trustchain;
  /** The Ledger Sync trustchain of the seed this identity was connected with. */
  readonly ledgerSyncTrustchainId?: string;
};
