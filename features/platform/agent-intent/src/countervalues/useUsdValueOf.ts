import { useCallback, useEffect } from "react";
import BigNumber from "bignumber.js";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { useCurrenciesByIds } from "@features/platform-currencies";
import { useCalculateCountervalueCallback } from "@features/platform-market-countervalues";
import type { AssetAmount } from "../display/intentSummary";
import { formatUsd, USD } from "./usdValue";

export type TrackUsdRates = (currencies: readonly CryptoOrTokenCurrency[]) => void;

export function useUsdValueOf(
  assets: readonly AssetAmount[],
  trackUsdRates: TrackUsdRates,
): (asset: AssetAmount) => string | undefined {
  const currencies = useCurrenciesByIds(assets.map(asset => asset.ledgerId));
  const toUsd = useCalculateCountervalueCallback({ to: USD });

  useEffect(() => {
    if (currencies.size > 0) trackUsdRates([...currencies.values()]);
  }, [currencies, trackUsdRates]);

  return useCallback(
    ({ ledgerId, exactAmount }: AssetAmount) => {
      const currency = currencies.get(ledgerId);
      const magnitude = currency?.units[0]?.magnitude;
      if (!currency || magnitude === undefined || exactAmount === undefined) return undefined;
      const baseUnits = new BigNumber(exactAmount).shiftedBy(magnitude);
      if (!baseUnits.isFinite()) return undefined;
      const usdBaseUnits = toUsd(currency, baseUnits);
      const usdMagnitude = USD.units[0]?.magnitude ?? 0;
      return usdBaseUnits ? formatUsd(usdBaseUnits.shiftedBy(-usdMagnitude).toNumber()) : undefined;
    },
    [currencies, toUsd],
  );
}
