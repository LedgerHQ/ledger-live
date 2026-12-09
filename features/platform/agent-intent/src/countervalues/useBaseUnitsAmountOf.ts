import { useCallback } from "react";
import { useCurrenciesByIds } from "@features/platform-currencies";
import { baseUnitsToDecimal, formatBaseUnits } from "../display/decimals";
import type { AssetAmount } from "../display/intentSummary";

const BALANCE_FRACTION_DIGITS = 8;

export function useBaseUnitsAmountOf(
  ledgerIds: readonly string[],
): (ledgerId: string, baseUnits: string) => AssetAmount | undefined {
  const currencies = useCurrenciesByIds(ledgerIds);
  return useCallback(
    (ledgerId: string, baseUnits: string) => {
      const currency = currencies.get(ledgerId);
      const magnitude = currency?.units[0]?.magnitude;
      if (!currency || magnitude === undefined) return undefined;
      const amount = formatBaseUnits(baseUnits, magnitude, BALANCE_FRACTION_DIGITS);
      if (amount === undefined) return undefined;
      return {
        ledgerId,
        ticker: currency.ticker,
        amount,
        exactAmount: baseUnitsToDecimal(baseUnits, magnitude),
      };
    },
    [currencies],
  );
}
