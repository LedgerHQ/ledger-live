import { useCallback, useMemo, useState } from "react";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type {
  AccountResourcesUsed,
  SponsoredFeeAsset,
} from "../../../bridge/generic-coin-framework/sponsored";
import type { Transaction } from "../../../generated/types";
import { sendFeatures } from "../../../bridge/descriptor/send/features";
import { formatResources } from "./feeResources";
import type { SponsoredShortfall, SponsoredShortfalls } from "./offerAffordability";
import { isOfferLive, type SponsoredOffer } from "./useSponsoredFeeQuote";
import { STANDARD_FEE_OPTION_ID } from "./types";
import type { FeeOptionAmounts, FeePaymentLabels, FeePaymentOption } from "./types";

type UseFeePaymentOptionsParams = Readonly<{
  selectedFeeOptionId: string;
  offers: readonly SponsoredOffer[];
  shortfalls: SponsoredShortfalls;
  feeOptionAmounts: FeeOptionAmounts | null;
  selectOption: (id: string) => void;
  labels: FeePaymentLabels;
  currency?: CryptoOrTokenCurrency;
  transaction?: Transaction | null;
  locale?: string;
}>;

export type FeePaymentOptions = Readonly<{
  options: readonly FeePaymentOption[];
  /** The option Confirm applies. */
  pendingId: string;
  confirmDisabled: boolean;
  onSelect: (id: string) => void;
  /** Applies the staged option; false, applying nothing, while it can't be picked. */
  confirm: () => boolean;
  /** Drops the staged option, so the next opening starts from the current pick. */
  reset: () => void;
  /** The ticker the sponsored fee's disclaimer names; null when no sponsored option is left. */
  disclaimerTicker: string | null;
}>;

type Staged = Readonly<{ id: string; feeAsset: SponsoredFeeAsset | null }>;

/** Why an offer can't be picked; null while it can. A loading offer can: Review waits. */
function blockedReason(
  offer: SponsoredOffer | undefined,
  shortfalls: SponsoredShortfalls,
): "gone" | "expired" | "unavailable" | SponsoredShortfall | null {
  if (!offer || offer.state === "withdrawn") return "gone";
  if (offer.state === "expired" || offer.state === "unavailable") return offer.state;
  return shortfalls[offer.id] ?? null;
}

const tickerOf = (asset: SponsoredFeeAsset | null | undefined): string | null =>
  asset?.unit?.code ?? null;

/** Stages a fee option until Confirm, then applies it. */
export function useFeePaymentOptions({
  selectedFeeOptionId,
  offers,
  shortfalls,
  feeOptionAmounts,
  selectOption,
  labels,
  currency,
  transaction,
  locale,
}: UseFeePaymentOptionsParams): FeePaymentOptions {
  const [staged, setStaged] = useState<Staged | null>(null);
  const pendingId = staged?.id ?? selectedFeeOptionId;
  const findOffer = useCallback((id: string) => offers.find(offer => offer.id === id), [offers]);

  const isBlocked = useCallback(
    (id: string) =>
      id !== STANDARD_FEE_OPTION_ID && blockedReason(findOffer(id), shortfalls) !== null,
    [findOffer, shortfalls],
  );
  // The clock is read too: the screen may have sat past an expiry its timer hasn't marked yet.
  const isBlockedNow = useCallback(
    (id: string) => {
      const offer = findOffer(id);
      return isBlocked(id) || (offer?.state === "live" && !isOfferLive(offer, Date.now()));
    },
    [isBlocked, findOffer],
  );
  const confirmDisabled = isBlocked(pendingId);

  const onSelect = useCallback(
    (id: string) => {
      if (isBlockedNow(id)) return;
      setStaged({ id, feeAsset: findOffer(id)?.feeAsset ?? null });
    },
    [isBlockedNow, findOffer],
  );

  const reset = useCallback(() => setStaged(null), []);

  const confirm = useCallback(() => {
    if (isBlockedNow(pendingId)) return false;
    if (pendingId !== selectedFeeOptionId) selectOption(pendingId);
    setStaged(null);
    return true;
  }, [isBlockedNow, pendingId, selectedFeeOptionId, selectOption]);

  const options: readonly FeePaymentOption[] = useMemo(() => {
    const resourcesOf = (used: AccountResourcesUsed | null | undefined) =>
      used ? formatResources(used, locale) : null;
    const sponsoredRows = offers
      .filter(offer => offer.state !== "withdrawn")
      .map((offer): FeePaymentOption => {
        const ticker = tickerOf(offer.feeAsset) ?? "";
        const reason = blockedReason(offer, shortfalls);
        let note: string | null = null;
        if (reason === "feeToken" || reason === "native") note = labels.shortfall(reason, ticker);
        else if (reason === "unavailable") note = labels.quoteUnavailable;
        return {
          id: offer.id,
          label: labels.sponsored,
          paidInLabel: labels.sponsoredPaidIn(ticker),
          fee: feeOptionAmounts?.options[offer.id] ?? null,
          savings: feeOptionAmounts?.savings[offer.id] ?? null,
          selected: pendingId === offer.id,
          disabled: reason !== null,
          note,
          resources: resourcesOf(offer.quote?.resources),
        };
      });
    return [
      ...sponsoredRows,
      {
        id: STANDARD_FEE_OPTION_ID,
        label: labels.regular,
        paidInLabel: labels.regularPaidIn,
        fee: feeOptionAmounts ? { ...feeOptionAmounts.standard, originalValue: null } : null,
        savings: null,
        selected: pendingId === STANDARD_FEE_OPTION_ID,
        disabled: false,
        note: null,
        resources: resourcesOf(sendFeatures.getFeeResources(currency, transaction)),
      },
    ];
  }, [offers, shortfalls, labels, feeOptionAmounts, pendingId, currency, transaction, locale]);

  const committedOffer = offers.find(
    offer => offer.id === selectedFeeOptionId && offer.state !== "withdrawn",
  );
  const firstOffer = offers.find(offer => offer.state !== "withdrawn");
  const stagedSponsored = staged && staged.id !== STANDARD_FEE_OPTION_ID ? staged : null;
  const disclaimerTicker = stagedSponsored
    ? tickerOf(stagedSponsored.feeAsset)
    : (tickerOf(committedOffer?.feeAsset) ?? tickerOf(firstOffer?.feeAsset));

  return { options, pendingId, confirmDisabled, onSelect, confirm, reset, disclaimerTicker };
}
