import { useMemo } from "react";
import type { NewSettingsTrackingValue } from "../logic/newSettingsTracking";
import { useApolloHiddenSettings } from "./useApolloHiddenSettings";
import { useIsNewSettingsEnabled } from "./useIsNewSettingsEnabled";

/** The `newSettings` tracking property, kept as the same object until the flag changes. */
export function useNewSettingsTrackingValue(): NewSettingsTrackingValue {
  const enabled = useIsNewSettingsEnabled();
  const hiddenSettings = useApolloHiddenSettings(false);

  return useMemo(() => ({ enabled, params: { hiddenSettings } }), [enabled, hiddenSettings]);
}
