import { useMemo } from "react";
import BigNumber from "bignumber.js";
import type { Unit } from "@domain/entity-currency-unit";
import { formatFeeOptionAmounts } from "./feeAmounts";
import { compareFeeOptions, showsBaseline, type FeeComparison } from "./feeComparison";
import type { SponsoredShortfalls } from "./offerAffordability";
import type { FeeOptionAmounts, SponsoredFeeAmounts } from "./types";
import type { SponsoredFeeQuoteResult, SponsoredOffer } from "./useSponsoredFeeQuote";

type UseSponsoredFeeAmountsParams = Readonly<{
  offers: readonly SponsoredOffer[];
  shortfalls: SponsoredShortfalls;
  valueInFiat: SponsoredFeeQuoteResult["valueInFiat"];
  committedOfferId: string | null;
  /** The main account's unit, which the standard fee is paid in. */
  nativeUnit: Unit | null | undefined;
  fiatUnit: Unit;
  /** The Regular fee the Amount screen shows (the transaction status' estimate), native base units. */
  shownRegularFee: BigNumber | null | undefined;
  locale?: string;
}>;

export type SponsoredFeeAmountsDisplay = Readonly<{
  comparison: FeeComparison | null;
  feeOptionAmounts: FeeOptionAmounts | null;
  /** The committed option next to Regular; null on Regular or until it is quoted. */
  sponsoredFeeAmounts: SponsoredFeeAmounts | null;
  /** What the committed option saves; null unless it is cheaper in fiat. */
  savingsFiatFormatted: string | null;
  /** The option Regular is nudged towards: the cheapest affordable one, at most as dear as Regular. */
  nudgeOfferId: string | null;
  /** What the nudged option saves; null unless cheaper in fiat, or when the Regular fee the Amount
   * screen shows reads differently from the one compared. */
  nudgeSavingsFiatFormatted: string | null;
}>;

export function useSponsoredFeeAmounts({
  offers,
  shortfalls,
  valueInFiat,
  committedOfferId,
  nativeUnit,
  fiatUnit,
  shownRegularFee,
  locale,
}: UseSponsoredFeeAmountsParams): SponsoredFeeAmountsDisplay {
  const comparison = useMemo(
    () =>
      nativeUnit
        ? compareFeeOptions({
            options: offers.map(({ id, quote, state }) => ({
              id,
              quote,
              live: state === "live",
              affordable: !shortfalls[id],
            })),
            nativeUnit,
            fiatUnit,
            valueInFiat,
          })
        : null,
    [offers, shortfalls, nativeUnit, fiatUnit, valueInFiat],
  );

  const feeOptionAmounts = useMemo(
    () => (comparison ? formatFeeOptionAmounts(comparison, fiatUnit, locale) : null),
    [comparison, fiatUnit, locale],
  );

  const sponsoredFeeAmounts = useMemo(() => {
    const sponsored = committedOfferId ? feeOptionAmounts?.options[committedOfferId] : undefined;
    return feeOptionAmounts && sponsored
      ? { sponsored, standard: feeOptionAmounts.standard }
      : null;
  }, [committedOfferId, feeOptionAmounts]);

  const savingsFiatFormatted = committedOfferId
    ? (feeOptionAmounts?.savings[committedOfferId] ?? null)
    : null;

  const nudgeOfferId = comparison?.cheapestOptionId ?? null;
  const nudged = comparison?.options.find(option => option.id === nudgeOfferId);
  const regularShownAsCompared = useMemo(() => {
    if (
      !comparison?.regular ||
      !nudged?.comparedIn ||
      !shownRegularFee?.isFinite() ||
      shownRegularFee.lt(0) ||
      !nativeUnit
    ) {
      return false;
    }
    const shownAmount = shownRegularFee.integerValue(BigNumber.ROUND_CEIL);
    return showsBaseline({
      regular: comparison.regular,
      comparedIn: nudged.comparedIn,
      shownAmount,
      shownFiat: valueInFiat({ type: "native", unit: nativeUnit }, BigInt(shownAmount.toFixed())),
      nativeUnit,
      fiatUnit,
    });
  }, [comparison, nudged, shownRegularFee, nativeUnit, fiatUnit, valueInFiat]);
  const nudgeSavingsFiatFormatted =
    nudgeOfferId && regularShownAsCompared
      ? (feeOptionAmounts?.savings[nudgeOfferId] ?? null)
      : null;

  return useMemo(
    () => ({
      comparison,
      feeOptionAmounts,
      sponsoredFeeAmounts,
      savingsFiatFormatted,
      nudgeOfferId,
      nudgeSavingsFiatFormatted,
    }),
    [
      comparison,
      feeOptionAmounts,
      sponsoredFeeAmounts,
      savingsFiatFormatted,
      nudgeOfferId,
      nudgeSavingsFiatFormatted,
    ],
  );
}
