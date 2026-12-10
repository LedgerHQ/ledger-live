import React, { useState } from "react";
import {
  ChecksScreen,
  DeviceOnboardingFlowPortsProvider,
  checksScreenForPhase,
  phaseOf,
  toChecksScreenProps,
  type OnboardingDevice,
} from "@features/flow-device-onboarding";
import { AllowManagerDialog, AppsRestoreDialog } from "@features/flow-device-onboarding/web";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import type { DeviceOnboardingRunHost } from "LLD/hooks/useDeviceOnboardingRunHost";
import { deviceOnboardingQaPorts } from "./deviceOnboardingFlowPorts";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";

type DeviceOnboardingFunnelProps = Readonly<{
  funnel: DeviceOnboardingQaFunnelProps;
  host: DeviceOnboardingRunHost;
}>;

const noop = () => undefined;
const noTracking = {
  funnelProps: null,
  trackClick: noop,
  screensFor: () => [],
};

/**
 * The seeded checks of the QA funnel, with the OS update offer, the allow manager and the apps
 * restore. The screens the checks do not cover (connecting, failed) keep the placeholder.
 */
export function DeviceOnboardingFunnel({ funnel, host }: DeviceOnboardingFunnelProps) {
  const { machineState, context, sessionDevice, send, updateFlow } = host;
  // The session has no device while the OS update reboots it: the dialogs keep naming the last one.
  const [lastSessionDevice, setLastSessionDevice] = useState(sessionDevice);
  if (sessionDevice && sessionDevice !== lastSessionDevice) setLastSessionDevice(sessionDevice);
  const onboardedOnEntry = context?.onboardedOnEntry ?? null;
  const returningFromFirmwareUpdate = context?.returningFromFirmwareUpdate === true;
  const phase = phaseOf(machineState, onboardedOnEntry, returningFromFirmwareUpdate);
  const screenState = checksScreenForPhase(
    phase,
    machineState,
    context?.checksPaused === true,
    onboardedOnEntry === true,
  );

  const shownSessionDevice = sessionDevice ?? lastSessionDevice;
  const device: OnboardingDevice | null = shownSessionDevice
    ? {
        id: shownSessionDevice.sessionId,
        name: shownSessionDevice.name,
        modelId: shownSessionDevice.modelId as DeviceModelId,
        wired: shownSessionDevice.wired,
      }
    : null;
  const deviceModel = device
    ? deviceOnboardingQaPorts.getDeviceModel(device.modelId)
    : { productName: "", actionModelId: null };

  const restoreOpen =
    updateFlow.phase === "restoring" ||
    updateFlow.phase === "reconnecting" ||
    (updateFlow.phase === "listing" && (updateFlow.isLocked || updateFlow.listingError !== null));
  const listing = updateFlow.phase === "listing";

  return (
    <DeviceOnboardingFlowPortsProvider ports={deviceOnboardingQaPorts}>
      {device && screenState ? (
        <ChecksScreen
          {...toChecksScreenProps({
            machineState,
            screenState,
            genuineFailureKind: context?.genuineFailureKind ?? null,
            inChecksPhase: phase === "checks",
            firmwareVersion: context?.firmwareVersion ?? null,
            availableFirmwareVersion: context?.availableFirmwareVersion ?? null,
            firmwareUpToDate: context?.firmwareUpToDate === true,
            suspendSheets: updateFlow.phase !== "idle",
            updateAfterSetup: false,
            tracking: noTracking,
            send,
            onUpdateAccepted: noop,
            onQuit: funnel.onClose,
          })}
          device={device}
          onOpenExperimentalSettings={noop}
        />
      ) : (
        <DeviceOnboardingFunnelPlaceholder {...funnel} />
      )}
      <AllowManagerDialog
        isOpen={updateFlow.isAllowManagerOpen}
        deviceModel={deviceModel}
        deviceName={device?.name ?? ""}
        onClose={listing ? updateFlow.cancel : undefined}
      />
      <AppsRestoreDialog
        isOpen={restoreOpen}
        suspended={updateFlow.isAllowManagerOpen}
        productName={deviceModel.productName}
        apps={updateFlow.apps}
        isLocked={updateFlow.isLocked}
        error={updateFlow.listingError ?? updateFlow.restoreError}
        onRetry={updateFlow.retry}
        onCancel={listing ? updateFlow.cancel : undefined}
      />
    </DeviceOnboardingFlowPortsProvider>
  );
}
