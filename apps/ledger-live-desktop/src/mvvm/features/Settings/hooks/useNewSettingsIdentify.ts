import { useEffect, useRef } from "react";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { updateIdentify } from "~/renderer/analytics/segment";

/** Sends `newSettings` to the user properties again each time the flag resolves or changes. */
export function useNewSettingsIdentify(): void {
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  const identifiedValue = useRef(isNewSettingsEnabled);

  useEffect(() => {
    if (identifiedValue.current === isNewSettingsEnabled) return;
    identifiedValue.current = isNewSettingsEnabled;
    void updateIdentify();
  }, [isNewSettingsEnabled]);
}
