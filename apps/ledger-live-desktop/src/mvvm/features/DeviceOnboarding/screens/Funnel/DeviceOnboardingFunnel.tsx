import React from "react";
import { DeviceUnlockSheet, PowerOnSheet } from "@features/flow-device-onboarding/web";
import { ReconnectSheet } from "@features/flow-device-onboarding";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { DeviceOnboardingFunnelPlaceholder } from "../DeviceOnboardingQa/DeviceOnboardingFunnelPlaceholder";
import { useDeviceOnboardingFunnelSheets } from "./useDeviceOnboardingFunnelSheets";

// Opens the article beside the app: the funnel stays mounted, so the run and its session survive.
const openHelp = () => openURL(urls.troubleshootingUSB);

/** The funnel on Desktop: the current screen, with the sheets that the device state puts over it. */
export function DeviceOnboardingFunnel(funnel: DeviceOnboardingQaFunnelProps) {
  const { device, unlockOpen, powerOnOpen, reconnect, suspendSheets } =
    useDeviceOnboardingFunnelSheets({ run: funnel.run });
  const deviceModelId = device?.deviceModelId ?? null;
  const productName = device?.productName ?? "";

  return (
    <>
      <DeviceOnboardingFunnelPlaceholder {...funnel} />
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
        onQuit={funnel.onClose}
      />
      <ReconnectSheet
        connection={reconnect}
        productName={productName}
        suspendSheets={suspendSheets}
        onQuit={funnel.onClose}
        onGetHelp={openHelp}
      />
    </>
  );
}
