import { useEffect } from "react";
import {
  setZcashShieldedEnabled,
  setZcashShieldedSendSupported,
} from "@ledgerhq/live-common/bridge/zcashRouting";
import { useZcashShieldedMobileEnabled } from "./useZcashShieldedMobileEnabled";

const MOBILE_SUPPORTS_SHIELDED_SEND = false;

export function useZcashShieldedMirror(): void {
  const shieldedEnabledOnMobile = useZcashShieldedMobileEnabled();

  useEffect(() => {
    setZcashShieldedEnabled(shieldedEnabledOnMobile);
    setZcashShieldedSendSupported(MOBILE_SUPPORTS_SHIELDED_SEND);
  }, [shieldedEnabledOnMobile]);
}
