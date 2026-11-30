import { useMemo } from "react";
import { isSwapDisabledForFamily } from "@ledgerhq/live-common/account/index";
import { useFetchCurrencyAll } from "@ledgerhq/live-common/exchange/swap/hooks/index";
import { useFeatureFlaggedCurrencies } from "@features/platform-currencies";
import { resolveSwapConsole } from "@features/flow-account-detail-hero";
import { useAccountHeldAssets } from "../../hooks/useAccountHeldAssets";
import type { AccountDetailTarget } from "../../types";

export function useAccountSwapConsole(
  target: AccountDetailTarget | undefined,
): boolean | undefined {
  const heldAssets = useAccountHeldAssets(target?.accountUUID);
  const { data: swappableIds, isResolved } = useFetchCurrencyAll();
  const { deactivatedCurrencyIds } = useFeatureFlaggedCurrencies(!!process.env.MOCK);

  const isSwapAvailable = useMemo(() => {
    const swappable = new Set(swappableIds);
    return (heldAssets ?? []).some(
      ({ currency }) => !deactivatedCurrencyIds.has(currency.id) && swappable.has(currency.id),
    );
  }, [heldAssets, deactivatedCurrencyIds, swappableIds]);

  if (!target) return undefined;
  if (isSwapDisabledForFamily(target.currency.family)) return false;
  const isCurrencySupported = !deactivatedCurrencyIds.has(target.currency.id);
  if (isCurrencySupported && !isResolved) return undefined;
  return resolveSwapConsole("desktop", { isCurrencySupported, isSwapAvailable });
}
