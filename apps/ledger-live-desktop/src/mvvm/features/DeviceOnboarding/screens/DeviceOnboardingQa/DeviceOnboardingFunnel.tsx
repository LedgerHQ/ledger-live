import React from "react";
import {
  ChecksScreen,
  DeviceOnboardingFlowPortsProvider,
  checksScreenForPhase,
  phaseOf,
  toChecksScreenProps,
  type OnboardingDevice,
} from "@features/flow-device-onboarding";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { DeviceOnboardingUpdateDialogs } from "../../components/DeviceOnboardingUpdateDialogs";
import { useKnownSessionDevice } from "../../hooks/useKnownSessionDevice";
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
  const onboardedOnEntry = context?.onboardedOnEntry ?? null;
  const returningFromFirmwareUpdate = context?.returningFromFirmwareUpdate === true;
  const phase = phaseOf(machineState, onboardedOnEntry, returningFromFirmwareUpdate);
  const screenState = checksScreenForPhase(
    phase,
    machineState,
    context?.checksPaused === true,
    onboardedOnEntry === true,
  );

  const shownDevice = useKnownSessionDevice(sessionDevice);
  const device: OnboardingDevice | null = shownDevice
    ? {
        id: shownDevice.sessionId,
        name: shownDevice.name,
        modelId: shownDevice.modelId as DeviceModelId,
        wired: shownDevice.wired,
      }
    : null;

  return (
    <DeviceOnboardingFlowPortsProvider ports={deviceOnboardingQaPorts}>
      {/* A reconnection error keeps the placeholder, which shows the error and the retry. */}
      {device && screenState && !funnel.error ? (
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
            onQuit: updateFlow.phase === "idle" ? funnel.onClose : undefined,
          })}
          device={device}
          onOpenExperimentalSettings={noop}
        />
      ) : (
        <DeviceOnboardingFunnelPlaceholder {...funnel} />
      )}
      <DeviceOnboardingUpdateDialogs sessionDevice={sessionDevice} updateFlow={updateFlow} />
    </DeviceOnboardingFlowPortsProvider>
  );
}
