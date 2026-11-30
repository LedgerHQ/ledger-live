import { useTradeAvailability } from "@ledgerhq/asset-detail";
import { useAssetRouteLedgerIds } from "LLD/features/AssetDetail/hooks/useAssetRouteLedgerIds";
import { useAccountSwapConsole } from "LLD/features/AccountDetail/components/Hero/useAccountSwapConsole";
import { useAccountTargetFromPathname } from "LLD/features/AccountDetail/hooks/useAccountDetailTarget";
import { getSwapRouteAssetId } from "./useSwapViewModel";

export const useSwapAvailability = (pathname: string): boolean => {
  const routeAssetId = getSwapRouteAssetId(pathname);
  const { ledgerIds, isLoading } = useAssetRouteLedgerIds(routeAssetId);
  const { availableOnSwap, isResolved } = useTradeAvailability(ledgerIds);
  const accountSwapConsole = useAccountSwapConsole(useAccountTargetFromPathname(pathname));

  if (accountSwapConsole !== undefined) return accountSwapConsole;
  if (!routeAssetId) return true;
  // Show while loading to avoid a layout flicker; gate only once availability is known.
  if (isLoading || !isResolved) return true;
  return availableOnSwap;
};
