import BigNumber from "bignumber.js";
import { boundSavingsFiat } from "./boundFee";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_ORDER_STATUS,
  SPONSORED_PHASE,
  SPONSORED_SEND_EVENT,
  type SponsoredOrderStatus,
  type SponsoredSendEvent,
  type SponsoredSendTrackingInput,
  type SponsoredState,
} from "./types";

/** The funnel steps a state change completes, in order. */
export function getSponsoredSendEvents(
  prev: SponsoredState,
  next: SponsoredState,
): SponsoredSendEvent[] {
  if (next.order && next.order.orderId !== prev.order?.orderId) {
    return [SPONSORED_SEND_EVENT.ORDER_CREATED];
  }
  const events: SponsoredSendEvent[] = [];
  if (next.energyDelivered && !prev.energyDelivered) {
    events.push(SPONSORED_SEND_EVENT.ENERGY_DELIVERED);
  }
  if (next.phase !== prev.phase) {
    if (next.phase === SPONSORED_PHASE.DONE) events.push(SPONSORED_SEND_EVENT.SEND_SUCCESS);
    if (next.phase === SPONSORED_PHASE.FAILED) events.push(SPONSORED_SEND_EVENT.SEND_FAILED);
  }
  return events;
}

export function getSponsoredOrderStatus(
  state: Pick<SponsoredState, "order" | "phase" | "failureKind" | "energyDelivered">,
): SponsoredOrderStatus | null {
  if (!state.order) return null;
  if (state.energyDelivered) return SPONSORED_ORDER_STATUS.DELIVERED;
  const submitted =
    state.phase === SPONSORED_PHASE.POLLING ||
    (state.phase === SPONSORED_PHASE.FAILED &&
      state.failureKind !== SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  return submitted ? SPONSORED_ORDER_STATUS.SUBMITTED : SPONSORED_ORDER_STATUS.CREATED;
}

function toMajorUnits(amount: BigNumber, magnitude: number | undefined): number | null {
  return magnitude === undefined ? null : amount.shiftedBy(-magnitude).toNumber();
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
  const savingsFiat = approved && fee ? boundSavingsFiat(approved.comparison, fee) : null;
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
