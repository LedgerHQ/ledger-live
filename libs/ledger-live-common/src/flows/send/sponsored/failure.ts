import type { Account, AccountLike } from "@ledgerhq/types-live";
import type {
  RentPayment,
  SponsoredTransferBlock,
} from "../../../bridge/generic-coin-framework/sponsored";
import type { Transaction } from "../../../generated/types";
import {
  SponsoredAmountShortfallError,
  SponsoredRentShortfallError,
  SponsoredTransferFailedError,
} from "./errors";
import { amountSent, formatRentPayment, tokenSpendableAfterPending } from "./feeAsset";
import { getRentShortfall, type SponsoredShortfall } from "./offerAffordability";
import { SPONSORED_FAILURE_KIND, type SponsoredState } from "./types";

export const SPONSORED_FAILURE_MESSAGE = {
  INSUFFICIENT_FUNDS: "insufficientFunds",
  PRICE_INCREASED: "priceIncreased",
  RENT_PAYMENT: "rentPayment",
  PAYMENT_UNCONFIRMED: "paymentUnconfirmed",
  PAYMENT_FAILED: "paymentFailed",
  PAYMENT_EXPIRED: "paymentExpired",
  DELIVERY_FAILED: "deliveryFailed",
  BLOCKED_ENERGY: "blockedEnergy",
  BLOCKED_FEE: "blockedFee",
  BLOCKED_TRX: "blockedTrx",
  BLOCKED_TOKEN: "blockedToken",
  BLOCKED_UNREADABLE: "blockedUnreadable",
  TRANSFER: "transfer",
  TRANSFER_FAILED: "transferFailed",
  TRANSFER_UNCONFIRMED: "transferUnconfirmed",
} as const;

export type SponsoredFailureMessage =
  (typeof SPONSORED_FAILURE_MESSAGE)[keyof typeof SPONSORED_FAILURE_MESSAGE];

/** What the failure screen's main button does. */
export const SPONSORED_RETRY = {
  RETRY: "retry",
  ACCEPT_PRICE: "acceptPrice",
  /** Looks at the same order or transfer again, and pays nothing. */
  CHECK_AGAIN: "checkAgain",
  START_AGAIN: "startAgain",
} as const;

export type SponsoredRetry = (typeof SPONSORED_RETRY)[keyof typeof SPONSORED_RETRY];

const BLOCKED_MESSAGE: Record<SponsoredTransferBlock, SponsoredFailureMessage> = {
  energy: SPONSORED_FAILURE_MESSAGE.BLOCKED_ENERGY,
  fee: SPONSORED_FAILURE_MESSAGE.BLOCKED_FEE,
  trx: SPONSORED_FAILURE_MESSAGE.BLOCKED_TRX,
  token: SPONSORED_FAILURE_MESSAGE.BLOCKED_TOKEN,
  unreadable: SPONSORED_FAILURE_MESSAGE.BLOCKED_UNREADABLE,
};

function rentPaymentFailureMessage(
  rejection: SponsoredState["rentOrderRejection"],
): SponsoredFailureMessage {
  switch (rejection?.reason) {
    case "insufficientBalance":
      return SPONSORED_FAILURE_MESSAGE.INSUFFICIENT_FUNDS;
    case "priceAboveApproved":
      return SPONSORED_FAILURE_MESSAGE.PRICE_INCREASED;
    default:
      return SPONSORED_FAILURE_MESSAGE.RENT_PAYMENT;
  }
}

export function getSponsoredFailureMessage(
  state: Pick<
    SponsoredState,
    "failureKind" | "failureError" | "rentOrderRejection" | "transferBlock"
  >,
): SponsoredFailureMessage | null {
  switch (state.failureKind) {
    case null:
      return null;
    case SPONSORED_FAILURE_KIND.RENT_PAYMENT:
      return rentPaymentFailureMessage(state.rentOrderRejection);
    case SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED:
      return SPONSORED_FAILURE_MESSAGE.PAYMENT_UNCONFIRMED;
    case SPONSORED_FAILURE_KIND.PAYMENT_FAILED:
      return SPONSORED_FAILURE_MESSAGE.PAYMENT_FAILED;
    case SPONSORED_FAILURE_KIND.PAYMENT_EXPIRED:
      return SPONSORED_FAILURE_MESSAGE.PAYMENT_EXPIRED;
    case SPONSORED_FAILURE_KIND.DELIVERY_FAILED:
      return SPONSORED_FAILURE_MESSAGE.DELIVERY_FAILED;
    case SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED:
      return BLOCKED_MESSAGE[state.transferBlock ?? "unreadable"];
    case SPONSORED_FAILURE_KIND.TRANSFER:
      return state.failureError instanceof SponsoredTransferFailedError
        ? SPONSORED_FAILURE_MESSAGE.TRANSFER_FAILED
        : SPONSORED_FAILURE_MESSAGE.TRANSFER;
    case SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED:
      return SPONSORED_FAILURE_MESSAGE.TRANSFER_UNCONFIRMED;
  }
}

export function getSponsoredRetry(
  state: Pick<SponsoredState, "failureKind" | "rentOrderRejection" | "rentClosed">,
): SponsoredRetry {
  switch (state.failureKind) {
    case SPONSORED_FAILURE_KIND.PAYMENT_FAILED:
    case SPONSORED_FAILURE_KIND.PAYMENT_EXPIRED:
      return SPONSORED_RETRY.START_AGAIN;
    case SPONSORED_FAILURE_KIND.DELIVERY_FAILED:
      return state.rentClosed ? SPONSORED_RETRY.START_AGAIN : SPONSORED_RETRY.CHECK_AGAIN;
    case SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED:
    case SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED:
    case SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED:
      return SPONSORED_RETRY.CHECK_AGAIN;
    default:
      return state.rentOrderRejection?.reason === "priceAboveApproved"
        ? SPONSORED_RETRY.ACCEPT_PRICE
        : SPONSORED_RETRY.RETRY;
  }
}

/** The transaction the failure is about, for the user to look up; null when none was sent. */
export function getSponsoredFailureTxId(
  state: Pick<SponsoredState, "failureKind" | "paymentTxId" | "unresolvedTransfer">,
): string | null {
  switch (state.failureKind) {
    case null:
    case SPONSORED_FAILURE_KIND.RENT_PAYMENT:
    // Never on-chain, so there is nothing to look up.
    case SPONSORED_FAILURE_KIND.PAYMENT_EXPIRED:
      return null;
    case SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED:
      return state.unresolvedTransfer?.txId ?? null;
    default:
      return state.paymentTxId;
  }
}

/** The rent payment a refund is asked for; null until a failure follows its confirmation. */
export function getSponsoredRentPaymentTxId(
  state: Pick<SponsoredState, "failureKind" | "paymentTxId">,
): string | null {
  switch (state.failureKind) {
    case SPONSORED_FAILURE_KIND.DELIVERY_FAILED:
    case SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED:
    case SPONSORED_FAILURE_KIND.TRANSFER:
    case SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED:
      return state.paymentTxId;
    default:
      return null;
  }
}

export function formatSponsoredOfferedFee(
  state: Pick<SponsoredState, "rentOrderRejection">,
  locale: string,
): string | null {
  const rejection = state.rentOrderRejection;
  if (rejection?.reason !== "priceAboveApproved") return null;
  return formatRentPayment(rejection.offered, locale);
}

/** What a failed sponsored send lacks: a rent's shortfall, or the sent token for the amount. */
export type SponsoredFailureShortfall = SponsoredShortfall | "sentToken";

type RetryRentState = Pick<
  SponsoredState,
  "failureKind" | "rentOrderRejection" | "boundOffer" | "failureError"
>;

const NO_NETWORK_FEES = { rentPayment: 0n, transfer: 0n };

/** The rent Retry of a refused order pays; no other failure's Retry orders one. */
function rentOrderedOnRetry({
  rentOrderRejection,
  boundOffer,
  failureError,
}: RetryRentState): RentPayment | null {
  if (rentOrderRejection?.reason === "priceAboveApproved") return rentOrderRejection.offered;
  if (failureError instanceof SponsoredRentShortfallError) return failureError.rent;
  if (rentOrderRejection?.reason === "insufficientBalance" && boundOffer) {
    return { asset: boundOffer.asset, amount: boundOffer.rent };
  }
  return null;
}

/** What ordering the rent again on Retry would lack; null when it can be paid, or Retry orders
 * none. Accepting a price rise binds that price for every later Retry, so it must fit before it's
 * offered. A refused order is checked again at the rent it was refused at, else the approved one.
 * The amount is checked too: a rent paid in the native asset leaves it unchecked. */
export function getSponsoredRetryShortfall({
  state,
  mainAccount,
  account,
  transaction,
}: Readonly<{
  state: RetryRentState;
  mainAccount: Account | null;
  account: AccountLike | null | undefined;
  transaction: Transaction | null | undefined;
}>): SponsoredFailureShortfall | null {
  if (!mainAccount || !account || !transaction) return null;
  if (state.failureKind !== SPONSORED_FAILURE_KIND.RENT_PAYMENT) return null;
  const rent = rentOrderedOnRetry(state);
  const rentShortfall =
    rent &&
    getRentShortfall({
      mainAccount,
      account,
      transaction,
      rent,
      networkFees: state.boundOffer?.networkFees ?? NO_NETWORK_FEES,
    });
  if (rentShortfall) return rentShortfall;
  const amountShort =
    account.type === "TokenAccount" &&
    tokenSpendableAfterPending(account).lt(amountSent(account, transaction));
  return amountShort ? "sentToken" : null;
}

/** What the payer lacks when the order is refused for an insufficient balance. The provider's own
 * refusal doesn't say, so it's taken as the asset the rent is paid in. */
export function getRefusedOrderShortfall(
  state: Pick<SponsoredState, "boundOffer" | "failureError">,
): SponsoredFailureShortfall {
  if (state.failureError instanceof SponsoredRentShortfallError) {
    return state.failureError.shortfall;
  }
  if (state.failureError instanceof SponsoredAmountShortfallError) return "sentToken";
  return state.boundOffer?.asset.type === "native" ? "native" : "feeToken";
}

/** The paid rent's ticker, then the bound option's before anything is paid, then the live one's. */
export function getSponsoredFailureFeeTicker(
  state: Pick<SponsoredState, "rentPayment" | "boundOffer">,
  liveTicker: string,
): string {
  return state.rentPayment?.asset.unit?.code ?? state.boundOffer?.asset.unit?.code ?? liveTicker;
}
