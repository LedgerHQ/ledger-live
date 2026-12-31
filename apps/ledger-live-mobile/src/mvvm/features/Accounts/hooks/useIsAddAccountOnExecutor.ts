import { useCallback } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { useFeature } from "@features/platform-feature-flags";
import { getCustomAddAccountFlow } from "../utils/customAddAccountFlow";

export function useIsAddAccountOnExecutor(): (currency: CryptoCurrency) => boolean {
  const feature = useFeature("addAccountDeviceIntent");

  return useCallback(
    currency => {
      const isExcluded = feature?.params?.excludedCurrencyIds?.includes(currency.id) ?? false;
      const customFlow = getCustomAddAccountFlow(currency);
      const hasLegacyOnlyFlow = !!customFlow && !customFlow.addAccountExecutor;
      return !!feature?.enabled && !isExcluded && !hasLegacyOnlyFlow;
    },
    [feature],
  );
}
