import { useCallback } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { useFeature } from "@features/platform-feature-flags";
import { getCustomAddAccountFlow } from "../utils/customAddAccountFlow";

export function useIsAddAccountOnExecutor(): (currency: CryptoCurrency) => boolean {
  const feature = useFeature("addAccountDeviceIntent");

  return useCallback(
    currency =>
      !!feature?.enabled &&
      !!feature.params?.enabledCurrencyIds?.includes(currency.id) &&
      !getCustomAddAccountFlow(currency),
    [feature],
  );
}
