import { useMemo } from "react";
import { track, trackPage, type Props } from "@shared/analytics";
import type { ReceiveHelpQuestionId } from "../copy/useReceiveAddressCopy";
import {
  RECEIVE_PAGES,
  receiveEventProps,
  type ReceiveEventContext,
  type ReceivePage,
} from "./receiveTracking";

/** The `button` values of the address screen's `button_clicked` events, as the tracking plan names them. */
export type ReceiveAddressButton =
  | "close"
  | "continue"
  | "copy address"
  | "share address"
  | "verify address"
  | "dismiss verify popover"
  | "public address"
  | "private address"
  | "help"
  | "memo tag info"
  | "onboard account"
  | "activate asset";

/** `faq_clicked`'s `faq`: the question in English, whatever the app language. */
export const HELP_QUESTION_NAMES: Readonly<Record<ReceiveHelpQuestionId, string>> = {
  receiveFromExchange: "How to receive from exchanges?",
  receiveSecurely: "How to receive securely?",
};

/** The address screen's events, each with the page it happens on and the receive properties. */
export type ReceiveTracking = Readonly<{
  context: ReceiveEventContext;
  trackButton: (button: ReceiveAddressButton, page?: ReceivePage) => void;
  trackEvent: (event: string, page: ReceivePage, props?: Props) => void;
  trackPage: (page: ReceivePage, props?: Props) => void;
}>;

export function createReceiveTracking(context: ReceiveEventContext): ReceiveTracking {
  const trackEvent = (event: string, page: ReceivePage, props?: Props) =>
    void track(event, { ...props, ...receiveEventProps(page, context) });
  return {
    context,
    trackEvent,
    trackButton: (button, page = RECEIVE_PAGES.confirmation) =>
      trackEvent("button_clicked", page, { button }),
    trackPage: (page, props) =>
      void trackPage({ category: page, props: { ...props, ...receiveEventProps(page, context) } }),
  };
}

export function useReceiveTracking({
  asset,
  network,
  source,
}: ReceiveEventContext): ReceiveTracking {
  return useMemo(() => createReceiveTracking({ asset, network, source }), [asset, network, source]);
}
