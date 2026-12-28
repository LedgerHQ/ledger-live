import BigNumber from "bignumber.js";
import type { Unit } from "@domain/entity-currency-unit";
import { formatCurrencyUnitFragment } from "@ledgerhq/live-currency-format";
import type {
  RentPayment,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";

export type FeeCostPart = Readonly<{ unit: Unit; amount: BigNumber }>;

/** What an option takes from the user: its crypto parts in display order, and their fiat total in
 * fiat base units, null unless every nonzero part has a price. */
export type FeeCost = Readonly<{ parts: readonly FeeCostPart[]; fiat: BigNumber | null }>;

export type ComparedUnit = "fiat" | "native";

export type VsRegular = "cheaper" | "equal" | "dearer";

export type FeeOptionComparison = Readonly<{
  id: string;
  cost: FeeCost;
  /** Null when the option's cost and Regular's share no unit, or its quote isn't live. */
  vsRegular: VsRegular | null;
  comparedIn: ComparedUnit | null;
  /** Regular's displayed amount minus this option's, in fiat base units; null unless cheaper in fiat. */
  savingsFiat: BigNumber | null;
  /** In fiat base units; null when unpriced. */
  rentFiat: BigNumber | null;
  networkFeesFiat: BigNumber | null;
}>;

export type FeeComparison = Readonly<{
  /** Regular's cost; null until an option is quoted. */
  regular: FeeCost | null;
  /** The standard fee the options are compared to, in native base units; null with no live quote. */
  baseline: bigint | null;
  options: readonly FeeOptionComparison[];
  /** The live option to nudge towards: the cheapest affordable one, at most as dear as Regular. */
  cheapestOptionId: string | null;
}>;

export type QuotedFeeOption = Readonly<{
  id: string;
  quote: SponsoredFeeQuote | null;
  live: boolean;
  affordable: boolean;
}>;

type CompareFeeOptionsParams = Readonly<{
  /** In the order the seam lists them. */
  options: readonly QuotedFeeOption[];
  nativeUnit: Unit;
  fiatUnit: Unit;
  valueInFiat: (asset: SponsoredFeeAsset, amount: bigint) => BigNumber | null | undefined;
}>;

/** The amount `formatCurrencyUnit` shows, back in base units: amounts are compared as displayed. */
export function displayedAmount(unit: Unit, amount: BigNumber): BigNumber {
  const { integerPart, decimalPart } = formatCurrencyUnitFragment(unit, amount, {
    locale: "en-EN",
    useGrouping: false,
  });
  return new BigNumber(decimalPart ? `${integerPart}.${decimalPart}` : integerPart).shiftedBy(
    unit.magnitude,
  );
}

/** Regular's displayed fiat minus an option's, in fiat base units; null unless positive. */
export function displayedFiatSavings(
  regularFiat: BigNumber,
  optionFiat: BigNumber,
  fiatUnit: Unit,
): BigNumber | null {
  const savings = displayedAmount(fiatUnit, regularFiat).minus(
    displayedAmount(fiatUnit, optionFiat),
  );
  return savings.gt(0) ? savings : null;
}

const pricedAsset =
  (valueInFiat: CompareFeeOptionsParams["valueInFiat"]) =>
  (asset: SponsoredFeeAsset, amount: bigint): BigNumber | null => {
    if (amount === 0n) return new BigNumber(0);
    const fiat = valueInFiat(asset, amount);
    return fiat?.isFinite() && fiat.gt(0) ? fiat : null;
  };

/** The rent and the TRX burned next to it, one part when both are in the native asset. */
export function feeCostOf({
  rent,
  networkFees,
  nativeUnit,
  rentFiat,
  networkFeesFiat,
}: Readonly<{
  rent: RentPayment;
  networkFees: bigint;
  nativeUnit: Unit;
  rentFiat: BigNumber | null;
  networkFeesFiat: BigNumber | null;
}>): FeeCost {
  const parts: FeeCostPart[] =
    rent.asset.type === "native"
      ? [{ unit: nativeUnit, amount: new BigNumber((rent.amount + networkFees).toString()) }]
      : [
          { unit: rent.asset.unit, amount: new BigNumber(rent.amount.toString()) },
          ...(networkFees > 0n
            ? [{ unit: nativeUnit, amount: new BigNumber(networkFees.toString()) }]
            : []),
        ];
  return { parts, fiat: sumPriced([rentFiat, networkFeesFiat]) };
}

const sumPriced = (values: readonly (BigNumber | null)[]): BigNumber | null =>
  values.every(value => value !== null)
    ? values.reduce<BigNumber>((total, value) => total.plus(value ?? 0), new BigNumber(0))
    : null;

function compareDisplayed(
  regular: FeeCost,
  option: FeeCost,
  nativeUnit: Unit,
  fiatUnit: Unit,
): { comparedIn: ComparedUnit; difference: BigNumber } | null {
  if (regular.fiat && option.fiat) {
    return {
      comparedIn: "fiat",
      difference: displayedAmount(fiatUnit, regular.fiat).minus(
        displayedAmount(fiatUnit, option.fiat),
      ),
    };
  }
  const nativeOnly = (cost: FeeCost) =>
    cost.parts.length === 1 && cost.parts[0].unit.code === nativeUnit.code;
  if (!nativeOnly(regular) || !nativeOnly(option)) return null;
  return {
    comparedIn: "native",
    difference: displayedAmount(nativeUnit, regular.parts[0].amount).minus(
      displayedAmount(nativeUnit, option.parts[0].amount),
    ),
  };
}

const vsRegularOf = (difference: BigNumber): VsRegular => {
  if (difference.gt(0)) return "cheaper";
  return difference.isZero() ? "equal" : "dearer";
};

/** Prices every quoted option all-in and compares it with Regular, one shared baseline for all. */
export function compareFeeOptions({
  options,
  nativeUnit,
  fiatUnit,
  valueInFiat,
}: CompareFeeOptionsParams): FeeComparison {
  const price = pricedAsset(valueInFiat);
  const nativeAsset: SponsoredFeeAsset = { type: "native", unit: nativeUnit };
  const quoted = options.filter(
    (option): option is QuotedFeeOption & { quote: SponsoredFeeQuote } => option.quote !== null,
  );

  const baselineQuote = quoted.find(option => option.live)?.quote ?? null;
  const regularQuote = baselineQuote ?? quoted[0]?.quote ?? null;
  const regular: FeeCost | null = regularQuote && {
    parts: [{ unit: nativeUnit, amount: new BigNumber(regularQuote.originalValue.toString()) }],
    fiat: price(nativeAsset, regularQuote.originalValue),
  };

  const compared = quoted.map(({ id, quote, live }): FeeOptionComparison => {
    const networkFees = quote.networkFees.rentPayment + quote.networkFees.transfer;
    const rentFiat = price(quote.feeAsset, quote.value);
    const networkFeesFiat = price(nativeAsset, networkFees);
    const cost = feeCostOf({
      rent: { asset: quote.feeAsset, amount: quote.value },
      networkFees,
      nativeUnit,
      rentFiat,
      networkFeesFiat,
    });
    const comparison =
      live && regular ? compareDisplayed(regular, cost, nativeUnit, fiatUnit) : null;
    const vsRegular = comparison ? vsRegularOf(comparison.difference) : null;
    return {
      id,
      cost,
      vsRegular,
      comparedIn: comparison?.comparedIn ?? null,
      savingsFiat:
        comparison?.comparedIn === "fiat" && vsRegular === "cheaper" ? comparison.difference : null,
      rentFiat,
      networkFeesFiat,
    };
  });

  return {
    regular,
    baseline: baselineQuote?.originalValue ?? null,
    options: compared,
    cheapestOptionId: cheapestOptionId(compared, quoted, nativeUnit, fiatUnit),
  };
}

/** Whether a Regular fee shown elsewhere reads the same as the baseline, in the unit compared in. */
export function showsBaseline({
  regular,
  comparedIn,
  shownAmount,
  shownFiat,
  nativeUnit,
  fiatUnit,
}: Readonly<{
  regular: FeeCost;
  comparedIn: ComparedUnit;
  shownAmount: BigNumber;
  shownFiat: BigNumber | null;
  nativeUnit: Unit;
  fiatUnit: Unit;
}>): boolean {
  if (comparedIn === "native") {
    return displayedAmount(nativeUnit, shownAmount).eq(
      displayedAmount(nativeUnit, regular.parts[0].amount),
    );
  }
  const shownPriced = shownFiat?.isFinite() && shownFiat.gt(0) ? shownFiat : null;
  if (!shownPriced || !regular.fiat) return false;
  return displayedAmount(fiatUnit, shownPriced).eq(displayedAmount(fiatUnit, regular.fiat));
}

function displayedCost(
  option: FeeOptionComparison,
  nativeUnit: Unit,
  fiatUnit: Unit,
): BigNumber | null {
  if (option.comparedIn === "fiat" && option.cost.fiat) {
    return displayedAmount(fiatUnit, option.cost.fiat);
  }
  if (option.comparedIn === "native")
    return displayedAmount(nativeUnit, option.cost.parts[0].amount);
  return null;
}

// Fees equal to Regular's go to the sponsored option, and a tie between two goes to the one paid in
// the native asset.
function cheapestOptionId(
  compared: readonly FeeOptionComparison[],
  quoted: readonly (QuotedFeeOption & { quote: SponsoredFeeQuote })[],
  nativeUnit: Unit,
  fiatUnit: Unit,
): string | null {
  let cheapest: { id: string; cost: BigNumber } | null = null;
  for (const [index, option] of compared.entries()) {
    const { quote, affordable } = quoted[index];
    if (!affordable) continue;
    const atMostRegular = option.vsRegular === "cheaper" || option.vsRegular === "equal";
    const cost = atMostRegular ? displayedCost(option, nativeUnit, fiatUnit) : null;
    if (!cost) continue;
    const winsTie = quote.feeAsset.type === "native";
    if (!cheapest || cost.lt(cheapest.cost) || (cost.eq(cheapest.cost) && winsTie)) {
      cheapest = { id: option.id, cost };
    }
  }
  return cheapest?.id ?? null;
}
