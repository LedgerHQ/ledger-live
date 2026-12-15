import { trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "LLD/hooks/redux";

/** The machine's `offerSync` input: the Ledger Sync offer is possible on this install. */
export function useOfferSync(): boolean {
  const deviceOnboarding = useFeature("deviceOnboarding");
  const walletSync = useFeature("lldWalletSync");
  const hasTrustchain = Boolean(useSelector(trustchainSelector)?.rootId);

  return Boolean(
    deviceOnboarding?.enabled &&
    deviceOnboarding.params?.offerLedgerSync &&
    walletSync?.enabled &&
    !hasTrustchain,
  );
}
