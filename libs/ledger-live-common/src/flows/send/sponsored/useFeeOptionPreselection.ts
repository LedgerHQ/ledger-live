import { useEffect, useMemo } from "react";
import type { Account } from "@ledgerhq/types-live";
import { getNativeSpendableAfterPending } from "../../../bridge/generic-coin-framework/utils";
import type { FeeComparison } from "./feeComparison";
import type { SponsoredShortfalls } from "./offerAffordability";
import { STANDARD_FEE_OPTION_ID } from "./types";
import type { SponsoredOffer } from "./useSponsoredFeeQuote";
import type { SponsoredFeeSelection } from "./useSponsoredFeeSelection";

type FeeOptionToPreselectParams = Readonly<{
  offers: readonly SponsoredOffer[];
  shortfalls: SponsoredShortfalls;
  comparison: FeeComparison | null;
  mainAccount: Account | null;
}>;

const awaitsQuote = ({ state }: SponsoredOffer): boolean =>
  state === "loading" || state === "expired";

/** Null while a quote is awaited: the current option stays. */
function feeOptionToPreselect({
  offers,
  shortfalls,
  comparison,
  mainAccount,
}: FeeOptionToPreselectParams): string | null {
  if (offers.some(awaitsQuote)) return null;
  if (comparison?.cheapestOptionId) return comparison.cheapestOptionId;

  const regularFee = comparison?.baseline ?? null;
  const regularAffordable =
    regularFee === null ||
    !mainAccount ||
    getNativeSpendableAfterPending(mainAccount).gte(regularFee.toString());
  if (regularAffordable) return STANDARD_FEE_OPTION_ID;

  const payable = offers.find(({ id, state }) => state === "live" && !shortfalls[id]);
  return payable?.id ?? STANDARD_FEE_OPTION_ID;
}

export function useFeeOptionPreselection({
  active,
  offers,
  comparison,
  mainAccount,
  selection,
}: Readonly<{
  /** The Amount step, with nothing being signed or paid. */
  active: boolean;
  offers: readonly SponsoredOffer[];
  comparison: FeeComparison | null;
  mainAccount: Account | null;
  selection: Pick<
    SponsoredFeeSelection,
    | "selectedFeeOptionId"
    | "selectionOrigin"
    | "selectionSettled"
    | "shortfalls"
    | "preselectOption"
  >;
}>): void {
  const { selectedFeeOptionId, selectionOrigin, selectionSettled, shortfalls, preselectOption } =
    selection;
  const optionId = useMemo(
    () => feeOptionToPreselect({ offers, shortfalls, comparison, mainAccount }),
    [offers, shortfalls, comparison, mainAccount],
  );
  const moves =
    active &&
    selectionSettled &&
    selectionOrigin === "default" &&
    optionId !== null &&
    optionId !== selectedFeeOptionId;

  useEffect(() => {
    if (moves) preselectOption(optionId);
  }, [moves, optionId, preselectOption]);
}
