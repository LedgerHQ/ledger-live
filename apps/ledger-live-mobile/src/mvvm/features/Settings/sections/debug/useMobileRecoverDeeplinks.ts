import { useCallback, useMemo } from "react";
import type { SettingsDebugValues } from "@features/flow-settings-debug";
import { useFeature } from "@features/platform-feature-flags";
import { setOverride } from "@shared/feature-flags";
import { useDispatch } from "~/context/hooks";

const PROTECT_PROD_ID = "protect-prod";

export function useMobileRecoverDeeplinks() {
  const dispatch = useDispatch();
  const protectFeature = useFeature("protectServicesMobile");

  const recoverDeeplinks = useMemo<SettingsDebugValues["recoverDeeplinks"]>(() => {
    if (!protectFeature) return undefined;
    const id = protectFeature.params?.protectId;
    return { id, isProd: id === PROTECT_PROD_ID };
  }, [protectFeature]);

  const setProdDeeplinks = useCallback(
    (enabled: boolean) => {
      if (!protectFeature) return;
      const value = enabled
        ? { ...protectFeature, params: { ...protectFeature.params, protectId: PROTECT_PROD_ID } }
        : undefined;
      dispatch(setOverride({ key: "protectServicesMobile", value }));
    },
    [dispatch, protectFeature],
  );

  return { recoverDeeplinks, setProdDeeplinks };
}
