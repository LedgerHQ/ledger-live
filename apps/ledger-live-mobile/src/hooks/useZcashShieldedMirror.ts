import { useEffect } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { setZcashShieldedEnabled } from "@ledgerhq/live-common/bridge/zcashRouting";

export function useZcashShieldedMirror() {
  const shieldedEnabledOnMobile = useFeature("zcashShieldedMobile")?.enabled ?? false;

  useEffect(() => {
    setZcashShieldedEnabled(shieldedEnabledOnMobile);
  }, [shieldedEnabledOnMobile]);
}
