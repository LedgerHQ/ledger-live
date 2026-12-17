import { useEffect } from "react";
import { useFeature } from "@features/platform-feature-flags";
import type { WidgetCurrency } from "../core/types";
import { getWidgetsModule } from "../core/widgetsModule";

export function useMarketWidgetSettingsSync({
  currency,
  locale,
}: Readonly<{ currency: WidgetCurrency; locale: string }>) {
  const flag = useFeature("widgets");
  const enabled = flag?.enabled === true && flag.params?.market !== false;
  const { ticker, isCrypto, fractionDigits } = currency;

  useEffect(() => {
    getWidgetsModule()?.updateSettings(enabled, ticker, isCrypto, fractionDigits, locale);
  }, [enabled, ticker, isCrypto, fractionDigits, locale]);
}
