import { useCallback } from "react";
import { OsUpdateButton } from "../analytics/analyticsTypes";
import { useOsUpdateTracking } from "./OsUpdateTrackingProvider";

export function useTrackedClose(onClose: () => void) {
  const { trackClick } = useOsUpdateTracking();

  return useCallback(() => {
    trackClick(OsUpdateButton.CLOSE);
    onClose();
  }, [trackClick, onClose]);
}
