import { useEffect } from "react";
import { NativeModules, Platform } from "react-native";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "~/context/hooks";
import { counterValueCurrencySelector, localeSelector } from "~/reducers/settings";

type MarketWidgetSettingsModule = Readonly<{
  updateSettings: (
    enabled: boolean,
    ticker: string,
    isCrypto: boolean,
    fractionDigits: number,
    locale: string,
  ) => void;
}>;

export function MarketWidgetSettingsSync() {
  const flag = useFeature("widgets");
  const currency = useSelector(counterValueCurrencySelector);
  const locale = useSelector(localeSelector);
  const enabled = flag?.enabled === true && flag.params?.market !== false;
  const isCrypto = currency.type === "CryptoCurrency";
  const fractionDigits = currency.units[0].magnitude;

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const module: MarketWidgetSettingsModule | undefined = NativeModules.MarketWidgetSettingsModule;
    module?.updateSettings(enabled, currency.ticker, isCrypto, fractionDigits, locale);
  }, [enabled, currency.ticker, isCrypto, fractionDigits, locale]);

  return null;
}
