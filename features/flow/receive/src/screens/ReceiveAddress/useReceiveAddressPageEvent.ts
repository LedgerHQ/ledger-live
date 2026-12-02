import { useEffect, useRef } from "react";
import { RECEIVE_PAGES, type ReceiveTracking } from "../../tracking";

type Params = Readonly<{
  /** The address the screen shows. Absent while it does not: a gate has its own page. */
  shown: string | undefined;
  /** Coming back from the device verification shows the screen again. */
  verificationExits: number;
  isVerified: boolean;
  isVerifyPopoverDisplayed: boolean;
  canVerifyOnDevice: boolean;
  isTokenAssociationRequired: boolean;
  tracking: ReceiveTracking;
}>;

/** "Receive - Confirmation", each time the screen shows an address, or shows it again. */
export function useReceiveAddressPageEvent({ shown, verificationExits, ...state }: Params) {
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  useEffect(() => {
    if (!shown) return;
    const { tracking, ...props } = stateRef.current;
    tracking.trackPage(RECEIVE_PAGES.confirmation, props);
  }, [shown, verificationExits]);
}
