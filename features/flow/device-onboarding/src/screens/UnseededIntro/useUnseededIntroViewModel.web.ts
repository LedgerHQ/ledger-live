import { useState } from "react";
import { useUnseededIntroKaraokeCopy } from "../../copy/useKaraokeCopy";
import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { UnseededIntroWebScreenProps, UnseededIntroWebViewProps } from "./types";

const PHRASE_READING_MS = 2200;

export function useUnseededIntroViewModel({
  deviceModelId,
  counterfeitWarningEnabled,
  suspendSheets = false,
  onFinish,
  onClose,
}: UnseededIntroWebScreenProps): UnseededIntroWebViewProps {
  const { renderCounterfeitWarning } = useDeviceOnboardingFlowPorts();
  const [isWarningOpen, setIsWarningOpen] = useState(false);

  return {
    ...useUnseededIntroKaraokeCopy(),
    autoAdvanceMs: PHRASE_READING_MS,
    onClose,
    onAction: () => {
      if (counterfeitWarningEnabled) setIsWarningOpen(true);
      else onFinish();
    },
    renderCounterfeitWarning,
    counterfeitWarning: counterfeitWarningEnabled
      ? {
          isOpen: isWarningOpen && !suspendSheets,
          isSuspended: suspendSheets,
          deviceModelId,
          onProceed: () => {
            if (suspendSheets || !isWarningOpen) return;
            setIsWarningOpen(false);
            onFinish();
          },
          onDismiss: () => {
            if (!suspendSheets) setIsWarningOpen(false);
          },
        }
      : null,
  };
}
