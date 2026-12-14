import React from "react";
import { DeviceUnlockSheet, PowerOnSheet } from "@features/flow-device-onboarding/web";
import { QuitConfirmation, ReconnectSheet } from "@features/flow-device-onboarding";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { DeviceOnboardingFunnelPlaceholder } from "../DeviceOnboardingQa/DeviceOnboardingFunnelPlaceholder";
import { useDeviceOnboardingFunnelSheets } from "./useDeviceOnboardingFunnelSheets";
import { useFunnelQuit } from "./useFunnelQuit";

// Opens the article beside the app: the funnel stays mounted, so the run and its session survive.
const openHelp = () => openURL(urls.troubleshootingUSB);

/** The funnel on Desktop: the current screen, with the sheets that the device state puts over it. */
export function DeviceOnboardingFunnel(funnel: DeviceOnboardingQaFunnelProps) {
  const { device, unlockOpen, powerOnOpen, reconnect, holdingLockedScreen } =
    useDeviceOnboardingFunnelSheets({ run: funnel.run });
  const { onQuit, quitConfirmation } = useFunnelQuit({
    run: funnel.run,
    applyExits: funnel.applyExits,
    holdingLockedScreen,
    closeFirmwareHandover: funnel.closeFirmwareHandover,
    onDismissFunnel: funnel.onDismissFunnel,
    onFallbackClose: funnel.onClose,
  });
  const suspendSheets = holdingLockedScreen || quitConfirmation?.isOpen === true;
  const deviceModelId = device?.deviceModelId ?? null;
  const productName = device?.productName ?? "";

  return (
    <>
      <DeviceOnboardingFunnelPlaceholder {...funnel} onClose={onQuit} />
      <DeviceUnlockSheet
        isOpen={unlockOpen}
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
      {quitConfirmation ? <QuitConfirmation {...quitConfirmation} /> : null}
    </>
  );
}
