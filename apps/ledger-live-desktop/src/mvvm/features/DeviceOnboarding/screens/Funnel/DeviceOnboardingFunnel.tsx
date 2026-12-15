import React from "react";
import { DeviceUnlockSheet, PowerOnSheet } from "@features/flow-device-onboarding/web";
import {
  ChecksScreen,
  DeviceOnboardingFlowPortsProvider,
  QuitConfirmation,
  ReconnectSheet,
  checksScreenForPhase,
  phaseOf,
  toChecksScreenProps,
  type OnboardingDevice,
} from "@features/flow-device-onboarding";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { DeviceOnboardingUpdateDialogs } from "../../components/DeviceOnboardingUpdateDialogs";
import { useKnownSessionDevice } from "../../hooks/useKnownSessionDevice";
import { deviceOnboardingQaPorts } from "../DeviceOnboardingQa/deviceOnboardingFlowPorts";
import { DeviceOnboardingFunnelPlaceholder } from "../DeviceOnboardingQa/DeviceOnboardingFunnelPlaceholder";
import { useDeviceOnboardingFunnelSheets } from "./useDeviceOnboardingFunnelSheets";
import { useFunnelQuit } from "./useFunnelQuit";

type DeviceOnboardingFunnelProps = DeviceOnboardingQaFunnelProps &
  Readonly<{ host?: DeviceOnboardingRunHost }>;

// Opens the article beside the app: the funnel stays mounted, so the run and its session survive.
const openHelp = () => openURL(urls.troubleshootingUSB);
const noop = () => undefined;
const noTracking = {
  funnelProps: null,
  trackClick: noop,
  screensFor: () => [],
};

/** The funnel on Desktop: the current screen, with the sheets that the device state puts over it. */
export function DeviceOnboardingFunnel({ host, ...funnel }: DeviceOnboardingFunnelProps) {
  const { device, unlockOpen, powerOnOpen, reconnect, holdingLockedScreen } =
    useDeviceOnboardingFunnelSheets({ run: funnel.run });
  const { onQuit, quitConfirmation } = useFunnelQuit({
    run: funnel.run,
    applyExits: funnel.applyExits,
    holdingLockedScreen,
    closeFirmwareHandover: funnel.closeFirmwareHandover ?? host?.closeFirmwareHandover,
    onDismissFunnel: funnel.onDismissFunnel,
    onFallbackClose: funnel.onClose,
  });

  const updateFlowActive = host != null && host.updateFlow.phase !== "idle";
  const suspendSheets =
    holdingLockedScreen || quitConfirmation?.isOpen === true || updateFlowActive;
  const deviceModelId = device?.deviceModelId ?? null;
  const productName = device?.productName ?? "";

  const machineState = host?.machineState ?? null;
  const context = host?.context ?? null;
  const onboardedOnEntry = context?.onboardedOnEntry ?? null;
  const returningFromFirmwareUpdate = context?.returningFromFirmwareUpdate === true;
  const phase = phaseOf(machineState, onboardedOnEntry, returningFromFirmwareUpdate);
  const screenState = checksScreenForPhase(
    phase,
    machineState,
    context?.checksPaused === true,
    onboardedOnEntry === true,
  );
  const shownDevice = useKnownSessionDevice(host?.sessionDevice ?? null);
  const checksDevice: OnboardingDevice | null = shownDevice
    ? {
        id: shownDevice.sessionId,
        name: shownDevice.name,
        modelId: shownDevice.modelId as DeviceModelId,
        wired: shownDevice.wired,
      }
    : null;

  return (
    <DeviceOnboardingFlowPortsProvider ports={deviceOnboardingQaPorts}>
      {host && checksDevice && screenState && !funnel.error ? (
        <ChecksScreen
          {...toChecksScreenProps({
            machineState,
            screenState,
            genuineFailureKind: context?.genuineFailureKind ?? null,
            inChecksPhase: phase === "checks",
            firmwareVersion: context?.firmwareVersion ?? null,
            availableFirmwareVersion: context?.availableFirmwareVersion ?? null,
            firmwareUpToDate: context?.firmwareUpToDate === true,
            suspendSheets,
            updateAfterSetup: false,
            tracking: noTracking,
            send: host.send,
            onUpdateAccepted: noop,
            onQuit: updateFlowActive ? undefined : onQuit,
          })}
          device={checksDevice}
          onOpenExperimentalSettings={noop}
        />
      ) : (
        <DeviceOnboardingFunnelPlaceholder {...funnel} onClose={onQuit} />
      )}
      <DeviceUnlockSheet
        isOpen={unlockOpen && !updateFlowActive}
        deviceModelId={deviceModelId}
        productName={productName}
        deviceName={device?.deviceName}
      />
      <PowerOnSheet
        isOpen={powerOnOpen}
        deviceModelId={deviceModelId}
        productName={productName}
        deviceName={device?.deviceName}
        suspended={suspendSheets}
        onQuit={onQuit}
      />
      <ReconnectSheet
        connection={reconnect}
        productName={productName}
        suspendSheets={suspendSheets}
        onQuit={onQuit}
        onGetHelp={openHelp}
      />
      {quitConfirmation && !updateFlowActive ? <QuitConfirmation {...quitConfirmation} /> : null}
      {host ? (
        <DeviceOnboardingUpdateDialogs
          sessionDevice={host.sessionDevice}
          updateFlow={host.updateFlow}
        />
      ) : null}
    </DeviceOnboardingFlowPortsProvider>
  );
}
