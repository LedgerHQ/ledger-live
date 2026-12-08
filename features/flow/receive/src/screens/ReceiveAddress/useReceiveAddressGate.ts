import { useEffect, useMemo, useRef } from "react";
import type { ReceiveAddressCopy } from "../../copy/useReceiveAddressCopy";
import type { ReceiveGateType } from "../../types";
import {
  RECEIVE_PAGES,
  type ReceivePage,
  type ReceiveAddressButton,
  type ReceiveTracking,
} from "../../tracking";
import type { ReceiveGateView } from "./ReceiveAddressView.types";

const GATE_PAGES: Readonly<Record<ReceiveGateType, ReceivePage>> = {
  onboarding: RECEIVE_PAGES.onboardingRequired,
  activation: RECEIVE_PAGES.activationRequired,
};

const GATE_BUTTONS: Readonly<Record<ReceiveGateType, ReceiveAddressButton>> = {
  onboarding: "onboard account",
  activation: "activate asset",
};

type Params = Readonly<{
  gateType: ReceiveGateType | undefined;
  /** `false` while something else covers the gate, such as a service incident. */
  isVisible: boolean;
  copy: ReceiveAddressCopy;
  onResolveGate?: (refreshGate: () => void) => void;
  refreshGate: () => void;
  tracking: ReceiveTracking;
}>;

export function useReceiveAddressGate({
  gateType,
  isVisible,
  copy,
  onResolveGate,
  refreshGate,
  tracking,
}: Params): ReceiveGateView | undefined {
  const trackingRef = useRef(tracking);
  useEffect(() => {
    trackingRef.current = tracking;
  }, [tracking]);

  useEffect(() => {
    if (!gateType || !isVisible) return;
    trackingRef.current.trackPage(GATE_PAGES[gateType]);
  }, [gateType, isVisible]);

  return useMemo(() => {
    if (!gateType) return undefined;
    const { title, description, actionLabel } = copy.gates[gateType];
    const action = onResolveGate && {
      label: actionLabel,
      onPress: () => {
        tracking.trackButton(GATE_BUTTONS[gateType], GATE_PAGES[gateType]);
        onResolveGate(refreshGate);
      },
    };
    return { type: gateType, title, description, action };
  }, [gateType, copy.gates, onResolveGate, refreshGate, tracking]);
}
