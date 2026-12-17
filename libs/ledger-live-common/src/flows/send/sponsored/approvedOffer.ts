import { useMemo } from "react";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/index";
import type { Currency } from "@domain/entity-currency";
import type { FeeComparison } from "./feeComparison";
import type { ApprovedSponsoredOffer, SponsoredTransfer } from "./types";
import { isOfferLive, type SponsoredOffer } from "./useSponsoredFeeQuote";

const referenceOf = (asset: AssetInfo) =>
  "assetReference" in asset ? (asset.assetReference ?? null) : null;

export function sameAsset(a: AssetInfo, b: AssetInfo): boolean {
  return a.type === b.type && referenceOf(a) === referenceOf(b);
}

export function sameTransfer(a: SponsoredTransfer, b: SponsoredTransfer): boolean {
  return (
    a.sender === b.sender &&
    a.recipient === b.recipient &&
    a.amount === b.amount &&
    sameAsset(a.asset, b.asset)
  );
}

export const sponsoredTransferOf = ({
  sender,
  recipient,
  asset,
  amount,
}: SponsoredTransfer): SponsoredTransfer => ({ sender, recipient, asset, amount });

type ApprovedOfferInput = Readonly<{
  offer: SponsoredOffer | null;
  intent: SponsoredTransfer | null;
  comparison: FeeComparison | null;
  fiatCurrency: Currency;
}>;

/** The committed offer as Review approves it; null unless its quote is live. */
export function buildApprovedOffer(
  { offer, intent, comparison, fiatCurrency }: ApprovedOfferInput,
  now = Date.now(),
): ApprovedSponsoredOffer | null {
  const quote = offer?.quote;
  const compared = comparison?.options.find(option => option.id === offer?.id);
  if (!offer || !quote || !intent || !compared || comparison?.baseline == null) return null;
  if (!isOfferLive(offer, now)) return null;
  return {
    feeOptionId: offer.id,
    asset: quote.feeAsset,
    rent: quote.value,
    networkFees: quote.networkFees,
    topUp: quote.topUp,
    transfer: sponsoredTransferOf(intent),
    comparison: {
      fiatCurrency,
      comparedIn: compared.comparedIn,
      regularFee: comparison.baseline,
      regularFeeFiat: comparison.regular?.fiat ?? null,
      rent: quote.value,
      rentFiat: compared.rentFiat,
      networkFees: quote.networkFees.rentPayment + quote.networkFees.transfer,
      networkFeesFiat: compared.networkFeesFiat,
    },
  };
}

export function useApprovedSponsoredOffer(
  input: ApprovedOfferInput,
): ApprovedSponsoredOffer | null {
  const { offer, intent, comparison, fiatCurrency } = input;
  return useMemo(
    () => buildApprovedOffer({ offer, intent, comparison, fiatCurrency }),
    [offer, intent, comparison, fiatCurrency],
  );
}
