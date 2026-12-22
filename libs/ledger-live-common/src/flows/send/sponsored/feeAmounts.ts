import type BigNumber from "bignumber.js";
import type { Unit } from "@domain/entity-currency-unit";
import { formatCurrencyUnit } from "@ledgerhq/live-currency-format";
import { formatFeeCurrencyAmount } from "../utils/networkFeesDisplay";
import type { FeeComparison, FeeCost } from "./feeComparison";
import type { FeeAmountDisplay, FeeOptionAmounts, SponsoredFeeOptionAmount } from "./types";

const PARTS_SEPARATOR = " + ";

function formatCrypto(cost: FeeCost, locale: string | undefined): string {
  return cost.parts
    .map(part => formatFeeCurrencyAmount(part.unit, part.amount, locale))
    .join(PARTS_SEPARATOR);
}

/** Fiat leads when every part has a price; the crypto parts follow, or lead alone without one. */
export function formatFeeCost(
  cost: FeeCost,
  fiatUnit: Unit,
  locale: string | undefined,
): FeeAmountDisplay {
  const crypto = formatCrypto(cost, locale);
  return cost.fiat
    ? { value: formatFeeCurrencyAmount(fiatUnit, cost.fiat, locale), secondaryValue: crypto }
    : { value: crypto, secondaryValue: null };
}

export function formatFiatSavings(
  savingsFiat: BigNumber | null,
  fiatUnit: Unit,
  locale?: string,
): string | null {
  return savingsFiat?.gt(0)
    ? formatCurrencyUnit(fiatUnit, savingsFiat, { showCode: true, disableRounding: true, locale })
    : null;
}

export function formatFeeOptionAmounts(
  comparison: FeeComparison,
  fiatUnit: Unit,
  locale?: string,
): FeeOptionAmounts | null {
  const { regular } = comparison;
  if (!regular) return null;
  const struckRegular = {
    fiat: regular.fiat ? formatFeeCurrencyAmount(fiatUnit, regular.fiat, locale) : null,
    native: formatCrypto(regular, locale),
  };
  const options = Object.fromEntries(
    comparison.options.map((option): [string, SponsoredFeeOptionAmount] => [
      option.id,
      {
        ...formatFeeCost(option.cost, fiatUnit, locale),
        originalValue:
          option.vsRegular === "cheaper" && option.comparedIn
            ? struckRegular[option.comparedIn]
            : null,
      },
    ]),
  );
  const savings = Object.fromEntries(
    comparison.options.map(option => [
      option.id,
      formatFiatSavings(option.savingsFiat, fiatUnit, locale),
    ]),
  );
  return { standard: formatFeeCost(regular, fiatUnit, locale), options, savings };
}
