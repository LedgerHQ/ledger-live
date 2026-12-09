import { useEffect, useRef } from "react";
import { useNewSettingsTrackingValue } from "@features/flow-settings";
import { updateIdentify } from "~/renderer/analytics/segment";

/** Sends `newSettings` to the user properties again each time the flag or its params change. */
export function useNewSettingsIdentify(): void {
  const trackingValue = useNewSettingsTrackingValue();
  const identifiedValue = useRef(trackingValue);

  useEffect(() => {
    if (identifiedValue.current === trackingValue) return;
    identifiedValue.current = trackingValue;
    void updateIdentify();
  }, [trackingValue]);
}
