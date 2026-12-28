import type BigNumber from "bignumber.js";
import type { Unit } from "@domain/entity-currency-unit";
import type { RentPayment } from "../../../bridge/generic-coin-framework/sponsored";
import { formatFeeCost, formatFiatSavings } from "./feeAmounts";
import { displayedFiatSavings, feeCostOf } from "./feeComparison";
import type {
  ApprovedSponsoredOffer,
  FeeAmountDisplay,
  SponsoredComparisonSnapshot,
} from "./types";

/** Paid in the approved asset, so its fiat price scales with the amount. */
function paidRentFiat(
  { rent, rentFiat }: SponsoredComparisonSnapshot,
  paid: RentPayment,
): BigNumber | null {
  return rentFiat && rent > 0n ? rentFiat.times(paid.amount.toString()).div(rent.toString()) : null;
}

/** All a bound send costs: the rent as ordered plus the network fees approved with it. */
export function formatBoundFee(
  { comparison }: ApprovedSponsoredOffer,
  paid: RentPayment,
  nativeUnit: Unit,
  locale?: string,
): FeeAmountDisplay {
  const cost = feeCostOf({
    rent: paid,
    networkFees: comparison.networkFees,
    nativeUnit,
    rentFiat: paidRentFiat(comparison, paid),
    networkFeesFiat: comparison.networkFeesFiat,
  });
  return formatFeeCost(cost, comparison.fiatCurrency.units[0], locale);
}

/** What a paid rent saves next to Regular, as Review compared them in fiat: an accepted price rise
 * scales the rent and can take the saving away. */
export function boundSavingsFiat(
  comparison: SponsoredComparisonSnapshot,
  paid: RentPayment,
): BigNumber | null {
  const { comparedIn, regularFeeFiat, networkFeesFiat, fiatCurrency } = comparison;
  const fiatUnit = fiatCurrency.units[0];
  const rentFiat = paidRentFiat(comparison, paid);
  if (comparedIn !== "fiat" || !regularFeeFiat || !rentFiat || !networkFeesFiat || !fiatUnit) {
    return null;
  }
  return displayedFiatSavings(regularFeeFiat, rentFiat.plus(networkFeesFiat), fiatUnit);
}

export function formatBoundSavings(
  { comparison }: ApprovedSponsoredOffer,
  paid: RentPayment,
  locale?: string,
): string | null {
  return formatFiatSavings(
    boundSavingsFiat(comparison, paid),
    comparison.fiatCurrency.units[0],
    locale,
  );
}
