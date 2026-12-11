import BigNumber from "bignumber.js";
import type { DistributionItem } from "@ledgerhq/types-live";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import type { Unit } from "@domain/entity-currency-unit";
import type { AllocationRow } from "../types";

type BuildAllocationRowsParams = Readonly<{
  distribution: readonly DistributionItem[];
  counterValueUnit: Unit;
  locale: string;
  discreet: boolean;
}>;

export const toPercentLabel = (share: number) => `${Math.round(share * 1e4) / 1e2}%`;

export function buildAllocationRows({
  distribution,
  counterValueUnit,
  locale,
  discreet,
}: BuildAllocationRowsParams): AllocationRow[] {
  const formatOptions = { showCode: true, locale, discreet };

  return distribution.map(({ currency, amount, countervalue, distribution: share }) => ({
    id: currency.id,
    name: currency.name,
    currency,
    percentLabel: toPercentLabel(share),
    description: formatCurrencyUnit(currency.units[0], new BigNumber(amount), formatOptions),
    formattedCountervalue: formatCurrencyUnit(
      counterValueUnit,
      new BigNumber(countervalue ?? 0),
      formatOptions,
    ),
  }));
}

type BuildOthersRowParams = Readonly<{
  grouped: readonly DistributionItem[];
  counterValueUnit: Unit;
  locale: string;
  discreet: boolean;
  id: string;
  name: string;
  description: string;
}>;

export function buildOthersRow({
  grouped,
  counterValueUnit,
  locale,
  discreet,
  id,
  name,
  description,
}: BuildOthersRowParams): AllocationRow {
  const share = grouped.reduce((sum, item) => sum + item.distribution, 0);
  const countervalue = grouped.reduce((sum, item) => sum + (item.countervalue ?? 0), 0);

  return {
    id,
    name,
    currency: undefined,
    percentLabel: toPercentLabel(share),
    description,
    formattedCountervalue: formatCurrencyUnit(counterValueUnit, new BigNumber(countervalue), {
      showCode: true,
      locale,
      discreet,
    }),
  };
}
