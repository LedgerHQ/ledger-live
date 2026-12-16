import { useMarketWidgetSettingsSync } from "@features/platform-widgets";
import { useSelector } from "~/context/hooks";
import { counterValueCurrencySelector, localeSelector } from "~/reducers/settings";

export function MarketWidgetSettingsSync() {
  const currency = useSelector(counterValueCurrencySelector);
  const locale = useSelector(localeSelector);
  useMarketWidgetSettingsSync({
    currency: {
      ticker: currency.ticker,
      isCrypto: currency.type === "CryptoCurrency",
      fractionDigits: currency.units[0].magnitude,
    },
    locale,
  });
  return null;
}
