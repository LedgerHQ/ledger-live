import type BigNumber from "bignumber.js";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/index";
import type { Currency } from "@domain/entity-currency";
import type {
  EnergyRentOrder,
  RentOrderRejection,
  RentPayment,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import type { ComparedUnit } from "./feeComparison";
import type { SponsoredShortfall } from "./offerAffordability";

export const STANDARD_FEE_OPTION_ID = "standard";

export const SPONSORED_PHASE = {
  IDLE: "IDLE",
  RENT_SIGNING: "RENT_SIGNING",
  POLLING: "POLLING",
  TRANSFER: "TRANSFER",
  DONE: "DONE",
  FAILED: "FAILED",
} as const;
export type SponsoredPhase = (typeof SPONSORED_PHASE)[keyof typeof SPONSORED_PHASE];

/**
 * Whether the provider serves this user, asked once per loaded seam and only for an asset the
 * provider takes as payment (`notApplicable` otherwise: nothing is asked). Fail closed: anything but
 * an explicit "allowed" is "blocked". `pending` also covers a missing seam, where nothing is asked.
 */
export type SponsoredEligibility = "pending" | "allowed" | "blocked" | "notApplicable";

export const SPONSORED_FAILURE_KIND = {
  RENT_PAYMENT: "RENT_PAYMENT",
  // Poll timeout or provider failure — same outcome: funds moved, retry re-crafts.
  DELIVERY_FAILED: "DELIVERY_FAILED",
  TRANSFER: "TRANSFER",
} as const;
export type SponsoredFailureKind =
  (typeof SPONSORED_FAILURE_KIND)[keyof typeof SPONSORED_FAILURE_KIND];

/** A fee amount: `value` leads, `secondaryValue` follows dimmed (the crypto amount when `value` is fiat). */
export type FeeAmountDisplay = Readonly<{ value: string; secondaryValue: string | null }>;

export type SponsoredFeeOptionAmount = FeeAmountDisplay &
  Readonly<{
    /** Regular's fee in the unit both were compared in, struck through; null unless this one is cheaper. */
    originalValue: string | null;
  }>;

/** The committed sponsored option's fee next to Regular's. */
export type SponsoredFeeAmounts = Readonly<{
  sponsored: SponsoredFeeOptionAmount;
  standard: FeeAmountDisplay;
}>;

/** Every quoted option's fee, all in, by option id. */
export type FeeOptionAmounts = Readonly<{
  standard: FeeAmountDisplay;
  options: Readonly<Record<string, SponsoredFeeOptionAmount>>;
  /** What each option saves next to Regular, formatted; null unless cheaper in fiat. */
  savings: Readonly<Record<string, string | null>>;
}>;

export type FeePaymentOption = Readonly<{
  id: string;
  label: string;
  paidInLabel: string;
  fee: SponsoredFeeOptionAmount | null;
  /** What it saves next to Regular, formatted; null unless cheaper in fiat. */
  savings: string | null;
  selected: boolean;
  disabled: boolean;
  /** Why the option can't be picked; null while it can. */
  note: string | null;
}>;

/** The fee payment options' copy, translated by each app. */
export type FeePaymentLabels = Readonly<{
  sponsored: string;
  sponsoredPaidIn: (ticker: string) => string;
  regular: string;
  regularPaidIn: string;
  /** Why a sponsored option can't be paid; `ticker` is its fee asset's. */
  shortfall: (shortfall: SponsoredShortfall, ticker: string) => string;
  /** Why a sponsored option without a current price can't be picked. */
  quoteUnavailable: string;
}>;

export type SponsoredState = Readonly<{
  phase: SponsoredPhase;
  order: EnergyRentOrder | null;
  // Coupled to order: cleared on retry-recraft, re-set at CRAFT_SUCCESS.
  toSign: string | null;
  rentPayment: RentPayment | null;
  payerAddress: string | null;
  // Delivery poll gates TX-C on receiverAddress's on-chain energy reaching energyNeeded.
  receiverAddress: string | null;
  energyNeeded: bigint | null;
  paymentTxId: string | null;
  failureKind: SponsoredFailureKind | null;
  failureError: Error | null;
  /** Why the rent order failed, when the flow can tell the user. */
  rentOrderRejection: RentOrderRejection | null;
  /** Retry stays off until then, in ms since epoch: a payment we sent may still land. */
  retryLockedUntil: number | null;
  /** The offer approved when Review was pressed, kept until reset or the next press. */
  reviewedOffer: ApprovedSponsoredOffer | null;
  /** The approval the cycle's crafts are bound to, from its first craft until reset: it outlives the
   * live offer. */
  boundOffer: ApprovedSponsoredOffer | null;
}>;

export const SPONSORED_SEND_EVENT = {
  ORDER_CREATED: "gas_sponsorship_order_created",
  ENERGY_DELIVERED: "gas_sponsorship_energy_delivered",
  SEND_SUCCESS: "gas_sponsorship_send_success",
  SEND_FAILED: "gas_sponsorship_send_failed",
} as const;
export type SponsoredSendEvent = (typeof SPONSORED_SEND_EVENT)[keyof typeof SPONSORED_SEND_EVENT];

/** What is known of the rent order. `submitted`: TX-A reached the provider, delivery unconfirmed. */
export const SPONSORED_ORDER_STATUS = {
  CREATED: "created",
  SUBMITTED: "submitted",
  DELIVERED: "delivered",
} as const;
export type SponsoredOrderStatus =
  (typeof SPONSORED_ORDER_STATUS)[keyof typeof SPONSORED_ORDER_STATUS];

/** What a sponsored send moves: an approval holds for this transfer only. */
export type SponsoredTransfer = Readonly<{
  sender: string;
  recipient: string;
  asset: AssetInfo;
  amount: bigint;
}>;

/** The fee comparison Review showed, frozen with the approval. Fiat amounts are in `fiatCurrency`
 * base units, null when unpriced; `networkFees` is the total burned, in native base units. */
export type SponsoredComparisonSnapshot = Readonly<{
  fiatCurrency: Currency;
  /** The unit the option was compared to Regular in; null when they share none. */
  comparedIn: ComparedUnit | null;
  regularFee: bigint;
  regularFeeFiat: BigNumber | null;
  rent: bigint;
  rentFiat: BigNumber | null;
  networkFees: bigint;
  networkFeesFiat: BigNumber | null;
}>;

/** The sponsored option approved on Review. `rent` is in `asset` base units. */
export type ApprovedSponsoredOffer = Readonly<{
  feeOptionId: string;
  asset: SponsoredFeeAsset;
  rent: bigint;
  networkFees: SponsoredFeeQuote["networkFees"];
  transfer: SponsoredTransfer;
  comparison: SponsoredComparisonSnapshot;
}>;

/** The option and the savings are read from `state.boundOffer`, which outlives the live offer. */
export type SponsoredSendTrackingInput = Readonly<{
  state: SponsoredState;
  /** The sponsored provider's fee option id. */
  provider: string | null;
  /** The option picked, reported until a craft binds one, and who picked it. */
  feeOption: string;
  feeOptionOrigin: string;
  fiatCurrency: Currency;
}>;
