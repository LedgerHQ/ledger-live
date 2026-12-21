import { useEffect } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { setZcashShieldedEnabled } from "@ledgerhq/live-common/bridge/zcashRouting";

export function useZcashShieldedMirror(): void {
  const shieldedEnabledOnMobile = useFeature("zcashShieldedMobile")?.enabled ?? false;

  useEffect(() => {
    setZcashShieldedEnabled(shieldedEnabledOnMobile);
  }, [shieldedEnabledOnMobile]);
}
