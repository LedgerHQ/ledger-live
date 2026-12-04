import type {
  MemberCredentials,
  Trustchain,
  TrustchainStream,
} from "@ledgerhq/ledger-key-ring-protocol/types";

export interface TrustchainPort {
  initMemberCredentials(): Promise<MemberCredentials>;
  restoreTrustchain(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
  ): Promise<Trustchain>;
  getApplicationStream(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
    options?: { readonly ignorePermissionsChecks?: boolean },
  ): Promise<TrustchainStream | undefined>;
}
