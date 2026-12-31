import BigNumber from "bignumber.js";
import type { RentPayment } from "../../../bridge/generic-coin-framework/sponsored";
import { displayedFiatSavings } from "./feeComparison";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_ORDER_STATUS,
  SPONSORED_PHASE,
  SPONSORED_SEND_EVENT,
  type SponsoredComparisonSnapshot,
  type SponsoredOrderStatus,
  type SponsoredSendEvent,
  type SponsoredSendTrackingInput,
  type SponsoredState,
} from "./types";

/** The funnel step a state change completes; null for any other change. */
export function getSponsoredSendEvent(
  prev: SponsoredState,
  next: SponsoredState,
): SponsoredSendEvent | null {
  if (next.order && next.order.orderId !== prev.order?.orderId) {
    return SPONSORED_SEND_EVENT.ORDER_CREATED;
  }
  if (next.phase === prev.phase) return null;
  switch (next.phase) {
    // A retry re-enters TRANSFER from FAILED, after the delivery was already counted.
    case SPONSORED_PHASE.TRANSFER:
      return prev.phase === SPONSORED_PHASE.RENT_SIGNING || prev.phase === SPONSORED_PHASE.POLLING
        ? SPONSORED_SEND_EVENT.ENERGY_DELIVERED
        : null;
    case SPONSORED_PHASE.DONE:
      return SPONSORED_SEND_EVENT.SEND_SUCCESS;
    case SPONSORED_PHASE.FAILED:
      return SPONSORED_SEND_EVENT.SEND_FAILED;
    default:
      return null;
  }
}

export function getSponsoredOrderStatus(
  state: Pick<SponsoredState, "order" | "phase" | "failureKind">,
): SponsoredOrderStatus | null {
  if (!state.order) return null;
  switch (state.phase) {
    case SPONSORED_PHASE.POLLING:
      return SPONSORED_ORDER_STATUS.SUBMITTED;
    case SPONSORED_PHASE.TRANSFER:
    case SPONSORED_PHASE.DONE:
      return SPONSORED_ORDER_STATUS.DELIVERED;
    case SPONSORED_PHASE.FAILED:
      return getFailedOrderStatus(state);
    default:
      return SPONSORED_ORDER_STATUS.CREATED;
  }
}

function getFailedOrderStatus(state: Pick<SponsoredState, "failureKind">): SponsoredOrderStatus {
  switch (state.failureKind) {
    case SPONSORED_FAILURE_KIND.DELIVERY_FAILED:
      return SPONSORED_ORDER_STATUS.SUBMITTED;
    case SPONSORED_FAILURE_KIND.TRANSFER:
      return SPONSORED_ORDER_STATUS.DELIVERED;
    case SPONSORED_FAILURE_KIND.RENT_PAYMENT:
    case null:
      return SPONSORED_ORDER_STATUS.CREATED;
  }
}

function toMajorUnits(amount: BigNumber, magnitude: number | undefined): number | null {
  return magnitude === undefined ? null : amount.shiftedBy(-magnitude).toNumber();
}

/** What the fee paid saves next to Regular, all in, as Review compared them in fiat: an accepted
 * price rise scales the rent and can take the saving away. */
function getSavingsFiat(
  fee: RentPayment | null,
  snapshot: SponsoredComparisonSnapshot | undefined,
): BigNumber | null {
  if (!fee || snapshot?.comparedIn !== "fiat") return null;
  const { regularFeeFiat, rent, rentFiat, networkFeesFiat, fiatCurrency } = snapshot;
  const fiatUnit = fiatCurrency.units[0];
  if (!regularFeeFiat || !rentFiat || !networkFeesFiat || rent <= 0n || !fiatUnit) return null;
  // Paid in the approved asset, so its fiat price scales with the amount.
  const paidRentFiat = rentFiat.times(fee.amount.toString()).div(rent.toString());
  return displayedFiatSavings(regularFeeFiat, paidRentFiat.plus(networkFeesFiat), fiatUnit);
}

export function getSponsoredSendTrackingProperties(
  event: SponsoredSendEvent,
  input: SponsoredSendTrackingInput,
): Record<string, string | number | null> {
  const { state, provider, feeOption, feeOptionOrigin } = input;
  const approved = state.boundOffer;
  const quotedFee = approved ? { asset: approved.asset, amount: approved.rent } : null;
  const fee = state.rentPayment ?? quotedFee;
  const fiatCurrency = approved?.comparison.fiatCurrency ?? input.fiatCurrency;
  const savingsFiat = getSavingsFiat(fee, approved?.comparison);
  return {
    provider,
    fee_option: approved?.feeOptionId ?? feeOption,
    fee_option_origin: feeOptionOrigin,
    order_status: getSponsoredOrderStatus(state),
    energy_ordered: state.energyNeeded === null ? null : Number(state.energyNeeded),
    fee_amount: fee
      ? toMajorUnits(new BigNumber(fee.amount.toString()), fee.asset.unit?.magnitude)
      : null,
    fee_currency: fee?.asset.unit?.code ?? null,
    savings_fiat: savingsFiat ? toMajorUnits(savingsFiat, fiatCurrency.units[0]?.magnitude) : null,
    fiat_currency: fiatCurrency.ticker,
    ...(event === SPONSORED_SEND_EVENT.SEND_FAILED && {
      failure_kind: state.failureKind,
      error_name: state.failureError?.name ?? null,
    }),
  };
}
