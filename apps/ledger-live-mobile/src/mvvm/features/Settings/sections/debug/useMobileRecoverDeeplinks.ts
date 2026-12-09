import { useCallback, useMemo } from "react";
import type { SettingsDebugValues } from "@features/flow-settings-debug";
import { useFeature } from "@features/platform-feature-flags";
import { FEATURE_FLAGS_DEFAULTS, selectFeature, setOverride } from "@shared/feature-flags";
import { useStore } from "~/context/hooks";

const PROTECT_PROD_ID = "protect-prod";

export function useMobileRecoverDeeplinks() {
  const store = useStore();
  const protectFeature = useFeature("protectServicesMobile");

  const recoverDeeplinks = useMemo<SettingsDebugValues["recoverDeeplinks"]>(() => {
    if (!protectFeature) return undefined;
    const id = protectFeature.params?.protectId;
    return { id, isProd: id === PROTECT_PROD_ID };
  }, [protectFeature]);

  const setProdDeeplinks = useCallback(
    (enabled: boolean) => {
      const key = "protectServicesMobile";
      if (!enabled && store.getState().featureFlags.overrides[key]) {
        store.dispatch(setOverride({ key, value: undefined }));
      }
      const feature = selectFeature(store.getState(), key);
      if (!feature || (feature.params?.protectId === PROTECT_PROD_ID) === enabled) return;

      const protectId = enabled ? PROTECT_PROD_ID : FEATURE_FLAGS_DEFAULTS[key].params?.protectId;
      store.dispatch(
        setOverride({ key, value: { ...feature, params: { ...feature.params, protectId } } }),
      );
    },
    [store],
  );

  return { recoverDeeplinks, setProdDeeplinks };
}
