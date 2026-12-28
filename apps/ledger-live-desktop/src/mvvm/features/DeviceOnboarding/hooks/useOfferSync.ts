import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "LLD/hooks/redux";

type UseOfferSyncOptions = Readonly<{
  /** The seeded funnel also needs `lldWalletSync`; an unseeded device does not. */
  requiresWalletSync?: boolean;
}>;

/** The machine's `offerSync` input: the Ledger Sync offer is possible on this install. */
export function useOfferSync({ requiresWalletSync = true }: UseOfferSyncOptions = {}): boolean {
  const deviceOnboarding = useFeature("deviceOnboarding");
  const walletSync = useFeature("lldWalletSync");
  const isLedgerSyncActive = useSelector(selectIsLedgerSyncActive);

  return Boolean(
    deviceOnboarding?.enabled &&
    deviceOnboarding.params?.offerLedgerSync &&
    (!requiresWalletSync || walletSync?.enabled) &&
    !isLedgerSyncActive,
  );
}
