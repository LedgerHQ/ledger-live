import { useEffect } from "react";
import { useFeature } from "@features/platform-feature-flags";
import {
  setZcashShieldedEnabled,
  setZcashShieldedSendSupported,
} from "@ledgerhq/live-common/bridge/zcashRouting";

const MOBILE_SUPPORTS_SHIELDED_SEND = false;

export function useZcashShieldedMirror(): void {
  const shieldedEnabledOnMobile = useFeature("zcashShieldedMobile")?.enabled ?? false;

  useEffect(() => {
    setZcashShieldedEnabled(shieldedEnabledOnMobile);
    setZcashShieldedSendSupported(MOBILE_SUPPORTS_SHIELDED_SEND);
  }, [shieldedEnabledOnMobile]);
}
