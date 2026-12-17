import { SPONSORED_PHASE, type SponsoredState } from "../types";

export const IDLE_SPONSORED_STATE: SponsoredState = {
  phase: SPONSORED_PHASE.IDLE,
  order: null,
  rentBeforeOrder: null,
  toSign: null,
  rentPayment: null,
  payerAddress: null,
  receiverAddress: null,
  energyNeeded: null,
  paymentTxId: null,
  energyDelivered: false,
  failureKind: null,
  failureError: null,
  rentOrderRejection: null,
  transferBlock: null,
  unresolvedTransfer: null,
  reviewedOffer: null,
  boundOffer: null,
};
