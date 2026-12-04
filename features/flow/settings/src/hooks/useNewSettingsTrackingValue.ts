import { useMemo } from "react";
import { useFeature } from "@features/platform-feature-flags";
import {
  getNewSettingsTrackingValue,
  type NewSettingsTrackingValue,
} from "../logic/newSettingsTracking";

/** The `newSettings` tracking property, kept as the same object until the flag changes. */
export function useNewSettingsTrackingValue(): NewSettingsTrackingValue {
  const flag = useFeature("newSettings");
  const enabled = flag?.enabled ?? false;
  const hideMyLedgerProvider = flag?.params?.hideMyLedgerProvider;
  const hideMockAppUpdate = flag?.params?.hideMockAppUpdate;

  return useMemo(
    () =>
      getNewSettingsTrackingValue({
        enabled,
        params: { hideMyLedgerProvider, hideMockAppUpdate },
      }),
    [enabled, hideMyLedgerProvider, hideMockAppUpdate],
  );
}
