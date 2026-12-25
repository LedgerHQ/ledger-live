import { useCallback, useEffect, useRef } from "react";
import { SPONSORED_PHASE, type ApprovedSponsoredOffer, type SponsoredState } from "./types";
import type { SponsoredSendActions } from "./useSponsoredSendOrchestration";

export type SponsoredRentPayment = Readonly<{
  isCrafting: boolean;
  /** Hands a signed TX-A to the provider; a second signature for the same order is dropped. */
  submitSignature: (combinedSignature: string) => void;
}>;

/** The app-agnostic half of the TX-A screen: crafts the order on entry and submits it once. */
export function useSponsoredRentPayment({
  state,
  actions,
  intentPending,
}: Readonly<{
  state: SponsoredState;
  actions: SponsoredSendActions;
  /** The transfer is being rebuilt: crafting now would refuse it as changed. */
  intentPending: boolean;
}>): SponsoredRentPayment {
  const { phase, order, paymentTxId, reviewedOffer } = state;

  // Mounted from Review (IDLE) and again on a retry that cleared the order (RENT_SIGNING).
  // Keyed by its offer: a reset during a craft drops its result, so the next one mustn't wait for it.
  const craftInFlightRef = useRef<{ offer: ApprovedSponsoredOffer | null } | null>(null);
  useEffect(() => {
    const needsCraft = phase === SPONSORED_PHASE.IDLE || phase === SPONSORED_PHASE.RENT_SIGNING;
    if (!needsCraft || order || intentPending) return;
    if (craftInFlightRef.current?.offer === reviewedOffer) return;
    const craft = { offer: reviewedOffer };
    craftInFlightRef.current = craft;
    void actions.craftRent(reviewedOffer).finally(() => {
      if (craftInFlightRef.current === craft) craftInFlightRef.current = null;
    });
  }, [phase, order, actions, reviewedOffer, intentPending]);

  const submittedOrderRef = useRef<typeof order>(null);
  const submitSignature = useCallback(
    (combinedSignature: string) => {
      if (!order || submittedOrderRef.current === order) return;
      submittedOrderRef.current = order;
      void actions.startRentPayment(combinedSignature, paymentTxId);
    },
    [order, actions, paymentTxId],
  );

  return { isCrafting: !order, submitSignature };
}
