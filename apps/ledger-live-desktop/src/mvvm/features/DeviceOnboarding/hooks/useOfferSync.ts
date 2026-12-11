import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "LLD/hooks/redux";

/** The machine's `offerSync` input: the Ledger Sync offer is possible on this install. */
export function useOfferSync(): boolean {
  const deviceOnboarding = useFeature("deviceOnboarding");
  const walletSync = useFeature("lldWalletSync");
  const isLedgerSyncActive = useSelector(selectIsLedgerSyncActive);

  return Boolean(
    deviceOnboarding?.enabled &&
    deviceOnboarding.params?.offerLedgerSync &&
    walletSync?.enabled &&
    !isLedgerSyncActive,
  );
}
