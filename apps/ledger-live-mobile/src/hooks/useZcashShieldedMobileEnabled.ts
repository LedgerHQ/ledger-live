import { useFeature } from "@features/platform-feature-flags";
import { featureFlagsOverridesSelector } from "@shared/feature-flags";
import { useSelector } from "~/context/hooks";

// TODO(LIVE-38168): accept a local override once the viewing key is protected at rest.
export function useZcashShieldedMobileEnabled(): boolean {
  const enabled = useFeature("zcashShieldedMobile")?.enabled ?? false;
  const setFromDebugMenu = useSelector(
    state => featureFlagsOverridesSelector(state).zcashShieldedMobile !== undefined,
  );
  return enabled && !setFromDebugMenu;
}
