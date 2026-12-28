import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { useFeature } from "@features/platform-feature-flags";

export function useIsAddAccountOnExecutor(
  currency: CryptoCurrency,
  legacyAddAccountOnly = false,
): boolean {
  const feature = useFeature("addAccountDeviceIntent");
  const isExcluded = feature?.params?.excludedCurrencyIds?.includes(currency.id) ?? false;
  return !!feature?.enabled && !isExcluded && !legacyAddAccountOnly;
}
