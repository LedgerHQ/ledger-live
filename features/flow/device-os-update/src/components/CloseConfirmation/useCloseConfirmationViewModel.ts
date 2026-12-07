import { useCallback } from "react";
import type { CloseConfirmationProps } from "@features/platform-device-os-update";
import { OsUpdateButton } from "../../analytics/analyticsTypes";
import { useOsUpdateTracking } from "../../hooks/OsUpdateTrackingProvider";

export function useCloseConfirmationViewModel({
  isOpen,
  onContinue,
  onCancel,
}: CloseConfirmationProps) {
  const { trackClick } = useOsUpdateTracking();
  const onPressContinue = useCallback(() => {
    trackClick(OsUpdateButton.CONTINUE);
    onContinue();
  }, [trackClick, onContinue]);
  const onPressCancel = useCallback(() => {
    trackClick(OsUpdateButton.CANCEL_OS_UPDATE);
    onCancel();
  }, [trackClick, onCancel]);

  return { isOpen, onDismiss: onContinue, onPressContinue, onPressCancel };
}

export type CloseConfirmationViewProps = ReturnType<typeof useCloseConfirmationViewModel>;
