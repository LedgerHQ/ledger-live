import { useCallback } from "react";
import { useCurrenciesByIds } from "@features/platform-currencies";
import { baseUnitsToDecimal, formatBaseUnits } from "../display/decimals";
import type { AssetAmount } from "../display/intentSummary";

export function useBaseUnitsAmountOf(
  ledgerIds: readonly string[],
): (ledgerId: string, baseUnits: string, maxFractionDigits?: number) => AssetAmount | undefined {
  const currencies = useCurrenciesByIds(ledgerIds);
  return useCallback(
    (ledgerId: string, baseUnits: string, maxFractionDigits?: number) => {
      const currency = currencies.get(ledgerId);
      const magnitude = currency?.units[0]?.magnitude;
      if (!currency || magnitude === undefined) return undefined;
      const amount = formatBaseUnits(baseUnits, magnitude, maxFractionDigits);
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
