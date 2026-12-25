import { useRef, useState } from "react";
import {
  karaokes,
  onboardingButtons,
  trackKaraokeAdvanced,
  trackKaraokeCompleted,
  trackOnboardingClick,
} from "@features/platform-device-onboarding-analytics";
import { isLegacyNano } from "../../logic/isLegacyNano";
import { useUnseededIntroKaraokeCopy } from "../../copy/useKaraokeCopy";
import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { UnseededIntroScreenProps, UnseededIntroViewProps } from "./types";

export function useUnseededIntroViewModel({
  deviceModelId,
  counterfeitWarningEnabled,
  funnelProps = null,
  suspendSheets = false,
  hasExperimentalHeader = false,
  onFinish,
  onClose,
}: UnseededIntroScreenProps): UnseededIntroViewProps {
  const copy = useUnseededIntroKaraokeCopy();
  const { renderCounterfeitWarning, touchscreenCounterfeitWarningEnabled } =
    useDeviceOnboardingFlowPorts();
  const isLegacy = isLegacyNano(deviceModelId);
  const needsWarning = isLegacy
    ? counterfeitWarningEnabled
    : touchscreenCounterfeitWarningEnabled === true;
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const hasFinished = useRef(false);

  // CONTINUE goes once, and never while another sheet (unlock, quit confirmation) is on top.
  // Marked done only when the funnel takes it, so a tap that races a lock can be retried.
  const finish = () => {
    if (suspendSheets || hasFinished.current) return;
    if (!onFinish()) return;
    hasFinished.current = true;
    if (funnelProps) trackKaraokeCompleted(karaokes.intro, funnelProps);
    setIsWarningOpen(false);
  };

  const { phrases } = copy;

  return {
    ...copy,
    hasExperimentalHeader,
    onAdvance: shownIndex => {
      if (funnelProps) {
        trackKaraokeAdvanced(karaokes.intro, funnelProps, shownIndex, phrases.length);
      }
    },
    onAction: () => {
      if (funnelProps) {
        trackOnboardingClick(onboardingButtons.startSetup, funnelProps, {
          page: karaokes.intro.page,
          karaokeType: karaokes.intro.karaokeType,
        });
      }
      if (needsWarning) setIsWarningOpen(true);
      else finish();
    },
    onClose,
    renderCounterfeitWarning,
    counterfeitWarning: needsWarning
      ? {
          isOpen: isWarningOpen && !suspendSheets,
          isSuspended: suspendSheets,
          deviceModelId,
          onProceed: () => {
            if (isWarningOpen) finish();
          },
          // Hiding the drawer for another sheet also calls this: keep it open to resume after.
          onDismiss: () => {
            if (!suspendSheets) setIsWarningOpen(false);
          },
        }
      : null,
  };
}
