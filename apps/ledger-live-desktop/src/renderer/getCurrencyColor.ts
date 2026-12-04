import { getCurrencyColor as commonGetCurrencyColor } from "@ledgerhq/live-common/currencies/index";
import { Currency } from "@domain/entity-currency";
import ensureContrast from "~/renderer/ensureContrast";
export const getCurrencyColor = (currency: Currency, bg?: string | null) => {
  const currencyColor = commonGetCurrencyColor(currency);
  return bg ? ensureContrast(currencyColor, bg) : currencyColor;
};
