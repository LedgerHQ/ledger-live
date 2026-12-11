import { useEffect } from "react";
import {
  onboardingButtons,
  onboardingPages,
  trackOnboardingClick,
  trackOnboardingPage,
  type FunnelProps,
} from "@features/platform-device-onboarding-analytics";
import { trackUpdateOfferEvent } from "../../logic/updateOfferTracking";
import {
  useChecksErrorDrawers,
  useFirmwareUpdateRequest,
} from "../../components/ChecksDrawers/useChecksDrawers";
import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { useSetupCopy } from "../../copy/useSetupCopy";
import { reconnectionSuspendsChecksDialogs } from "./checksDialogsSuspension";
import type { SetupScreenProps, SetupViewProps } from "./types";

export function useSetupViewModel({
  device,
  stage,
  checks,
  onQuit,
  suspendSheets = false,
  reportsRecoveryKey = false,
  connection = null,
  onLeaveReconnection,
  firmwareDeclined = false,
  funnelProps = null,
  hasExperimentalHeader = false,
  onOpenExperimentalSettings,
}: SetupScreenProps): SetupViewProps {
  const copy = useSetupCopy();
  const deviceModel = useDeviceOnboardingFlowPorts().getDeviceModel(device.modelId);

  const checksIdle = checks?.state === "idle";
  const pausedNotGenuine = checksIdle && checks.deviceNotGenuine;
  const productName = deviceModel.productName || device.modelId;
  const checksDialogsSuspended =
    suspendSheets || (reconnectionSuspendsChecksDialogs && connection !== null);
  const closeSheet = () => checks?.onCloseSheet();
  const quitAfterClosingError = () => {
    closeSheet();
    onQuit();
  };
  const { allowSheet: _allowSheet, ...errorDrawers } = useChecksErrorDrawers({
    device,
    state: checks?.state ?? null,
    error: checks?.error ?? null,
    onRetry: () => checks?.onRetry(),
    onCloseSheet: closeSheet,
    onErrorCancel: quitAfterClosingError,
    onSkipFirmwareCheck: checks?.onSkipFirmwareCheck,
    onAllowDismiss: onQuit,
    onNotGenuineClose: closeSheet,
    onOpenExperimentalSettings,
    funnelProps,
    suspendSheets: checksDialogsSuspended,
  });
  const offeredUpdate = checks?.state === "updating" ? checks.update : null;
  const { requestUpdate, unsupportedUpdate } = useFirmwareUpdateRequest({
    device,
    update: offeredUpdate,
    onAcceptUpdate: () => checks?.onAcceptUpdate(),
    onUnsupportedClosePressed: () => {
      if (funnelProps) trackOnboardingClick(onboardingButtons.close, funnelProps);
    },
    suspendSheets: checksDialogsSuspended,
    updateAfterSetup: stage.kind === "osCheck",
  });
  useUnsupportedUpdatePage(unsupportedUpdate.isOpen, unsupportedUpdate.isUsbRequired, funnelProps);

  return {
    infoCard: stage.infoCard,
    suspendInfoSheet: suspendSheets || connection !== null,
    reportsRecoveryKey,
    connection,
    onCloseReconnection: onLeaveReconnection ?? onQuit,
    updateOffer: {
      update: offeredUpdate,
      confirmSkip: checks?.confirmSkipUpdate === true,
      suspendSheets: suspendSheets || connection !== null || unsupportedUpdate.mounted,
      onUpdate: requestUpdate,
      onSkip: () => checks?.onDeclineUpdate(),
      ...(funnelProps ? { onTrack: event => trackUpdateOfferEvent(event, funnelProps) } : {}),
    },
    productName,
    suspendSheets,
    actionModelId: deviceModel.actionModelId,
    hasExperimentalHeader,
    ...(device.name ? { deviceName: device.name } : {}),
    title: copy.title,
    stepper: {
      stage,
      checksIdle,
      notGenuine: pausedNotGenuine,
      firmwareDeclined,
      productName,
    },
    closeLabel: copy.closeLabel,
    onAskLeave: onQuit,
    ...(checksIdle && !pausedNotGenuine
      ? {
          startLabel: copy.startLabel,
          onStart: () => {
            if (funnelProps) {
              trackOnboardingClick(onboardingButtons.initiateGenuineCheck, funnelProps);
            }
            checks.onStart();
          },
        }
      : {}),
    ...(pausedNotGenuine
      ? {
          supportLabel: copy.supportLabel,
          onContactSupport: errorDrawers.notGenuineDrawer.onContactSupport,
        }
      : {}),
    ...errorDrawers,
    unsupportedUpdate,
  };
}

function useUnsupportedUpdatePage(
  isOpen: boolean,
  isUsbRequired: boolean,
  funnelProps: FunnelProps | null,
) {
  useEffect(() => {
    if (!isOpen || !funnelProps) return;
    trackOnboardingPage(onboardingPages.osUpdateUnsupported, funnelProps, {
      reason: isUsbRequired ? "usb_required" : "not_eligible",
    });
  }, [isOpen, isUsbRequired, funnelProps]);
}
