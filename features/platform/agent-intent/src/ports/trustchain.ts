import type { TrustchainSDK } from "@ledgerhq/ledger-key-ring-protocol/types";

export type TrustchainPort = Pick<
  TrustchainSDK,
  "initMemberCredentials" | "restoreTrustchain" | "getApplicationStream"
>;
