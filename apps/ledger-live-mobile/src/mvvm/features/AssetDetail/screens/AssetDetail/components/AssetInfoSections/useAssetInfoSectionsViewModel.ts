import { useAssetMarketData } from "../../hooks/useAssetMarketData";

type Params = {
  marketApiId?: string;
  knownLedgerIds?: readonly string[];
  knownMarketId?: string;
};

export function useAssetInfoSectionsViewModel({
  marketApiId,
  knownLedgerIds,
  knownMarketId,
}: Params) {
  const { marketId, ledgerIds } = useAssetMarketData({
    marketApiId,
    knownLedgerIds,
    knownMarketId,
  });

  return { marketId, ledgerId: ledgerIds[0] };
}
