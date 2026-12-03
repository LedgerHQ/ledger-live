import type {
  MemberCredentials,
  Trustchain,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";

// Remove once the wallet pins an LKRP release that exports `TrustchainStream` (ts-libs#205).
export type TrustchainStreamView = {
  readonly path: string;
  readonly members: readonly TrustchainMember[];
  readonly closed: boolean;
};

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
  ): Promise<TrustchainStreamView | undefined>;
}
