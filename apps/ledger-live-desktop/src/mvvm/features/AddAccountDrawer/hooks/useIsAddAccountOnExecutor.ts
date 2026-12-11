import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { useFeature } from "@features/platform-feature-flags";

export function useIsAddAccountOnExecutor(currency: CryptoCurrency): boolean {
  const feature = useFeature("addAccountDeviceIntent");
  return !!feature?.enabled && !!feature.params?.enabledCurrencyIds?.includes(currency.id);
}
