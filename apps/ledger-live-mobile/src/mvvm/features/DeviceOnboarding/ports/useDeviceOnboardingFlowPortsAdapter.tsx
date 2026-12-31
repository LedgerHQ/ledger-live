import React, { useMemo } from "react";
import { Platform } from "react-native";
import { getDeviceModel } from "@ledgerhq/devices";
import type { DeviceModelInfo } from "@ledgerhq/types-live";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import { isOsUpdateSupported } from "@features/platform-device-os-update";
import { UpdateOnDesktopSheet } from "@features/flow-device-os-update/native";
import type {
  CounterfeitWarningSlotProps,
  DeviceOnboardingFlowPorts,
  FirmwareUpdateAvailableSlotProps,
  OnboardingDevice,
  QuitConfirmationModel,
  PowerOnSheetSlotProps,
  SkipLedgerSyncSlotProps,
  UnlockSheetSlotProps,
  UnsupportedUpdateSlotProps,
} from "@features/flow-device-onboarding";
import CounterfeitWarningDrawer from "LLM/features/Onboarding/components/CounterfeitWarningDrawer";
import FirmwareUpdateAvailableDrawer from "LLM/components/FirmwareUpdateAvailableDrawer";
import UnsupportedUpdateDrawer from "LLM/components/UnsupportedUpdateDrawer";
import SkipLedgerSyncDrawer from "LLM/components/SkipLedgerSyncDrawer";
import {
  isBleUpdateSupported,
  isNewFirmwareUpdateUxSupported,
} from "LLM/features/FirmwareUpdate/utils/isFirmwareUpdateSupported";
import { DeviceUnlockSheet } from "LLM/features/DeviceOnboarding/components/DeviceUnlockSheet";
import { PowerOnSheet } from "LLM/features/DeviceOnboarding/components/PowerOnSheet";
import { QuitConfirmation } from "LLM/features/DeviceOnboarding/components/QuitConfirmation";
import { useOnboardingOsUpdateEnabled } from "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider";
import { useOpenMyLedgerSetting } from "LLM/features/Settings/hooks/useOpenMyLedgerSetting";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { useFeature } from "@features/platform-feature-flags";
import { useIsExperimentalHeaderVisible } from "LLM/features/Settings/components/ExperimentalHeader";
import { urls } from "~/utils/urls";
import { toLiveDevice } from "./onboardingDevice";

function getOnboardingDeviceModel(modelId: OnboardingDevice["modelId"]) {
  const walletModelId = dmkToLedgerDeviceIdMap[modelId];
  return {
    productName: getDeviceModel(walletModelId).productName,
    actionModelId: toDeviceActionModelId(walletModelId),
  };
}

const setupInfoUrls = { faq: urls.faq, recoveryPhrase: urls.recoveryPhraseInfo };

function getContactSupportUrl(locale: string): string {
  const table = urls.contactSupportWebview;
  return locale in table ? table[locale as keyof typeof table] : table.en;
}

function withFirmware(device: OnboardingDevice, version: string) {
  const liveDevice = toLiveDevice(device);
  const info = {
    modelId: liveDevice.modelId,
    deviceInfo: { version },
    apps: [],
  } as unknown as DeviceModelInfo;
  return [liveDevice, info] as const;
}

function renderCounterfeitWarning({ deviceModelId, ...props }: CounterfeitWarningSlotProps) {
  return (
    <CounterfeitWarningDrawer {...props} deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]} />
  );
}

function renderFirmwareUpdateAvailable(props: FirmwareUpdateAvailableSlotProps) {
  return <FirmwareUpdateAvailableDrawer {...props} />;
}

function renderUnsupportedUpdate({ osUpdate, ...props }: UnsupportedUpdateSlotProps) {
  if (!osUpdate) return <UnsupportedUpdateDrawer {...props} />;
  return (
    <UpdateOnDesktopSheet
      isOpen={props.isOpen}
      onClose={props.onClose}
      page="device onboarding"
      onboardingPhase={osUpdate.phase}
      productName={props.productName}
      analyticsModelId={dmkToLedgerDeviceIdMap[osUpdate.modelId]}
      wired={osUpdate.wired}
      osVersionFrom={osUpdate.current}
      osVersionTo={osUpdate.available}
    />
  );
}

function renderSkipLedgerSync({ onClose, onActivate, onSkip, ...props }: SkipLedgerSyncSlotProps) {
  return (
    <SkipLedgerSyncDrawer
      isOpen={props.isOpen}
      handleClose={onClose}
      onClosePressed={props.onClosePressed}
      openSync={onActivate}
      skipSync={onSkip}
      trackingProps={props.trackingProps}
    />
  );
}

function renderDeviceUnlockSheet({ deviceModelId, deviceName }: UnlockSheetSlotProps) {
  return (
    <DeviceUnlockSheet
      deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]}
      deviceName={deviceName}
    />
  );
}

function renderPowerOnSheet({ deviceModelId, deviceName, onQuit }: PowerOnSheetSlotProps) {
  return (
    <PowerOnSheet
      deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]}
      deviceName={deviceName}
      onQuit={onQuit}
    />
  );
}

function renderQuitConfirmation(props: QuitConfirmationModel) {
  return <QuitConfirmation {...props} />;
}

/** Mobile implementation of the device onboarding flow ports. */
export function useDeviceOnboardingFlowPortsAdapter(): DeviceOnboardingFlowPorts {
  const osUpdateEnabled = useOnboardingOsUpdateEnabled();
  const hasExperimentalHeader = useIsExperimentalHeaderVisible();
  const onOpenExperimentalSettings = useOpenMyLedgerSetting("provider");
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  const counterfeitWarningEnabled = useFeature("lwmOnboardingCounterfeitWarning")?.enabled === true;

  return useMemo(
    () => ({
      getDeviceModel: getOnboardingDeviceModel,
      getContactSupportUrl,
      setupInfoUrls,
      isOsUpdateSupported: osUpdateEnabled ? isOsUpdateSupported : undefined,
      isBleUpdateSupported: (device, version) =>
        isBleUpdateSupported(...withFirmware(device, version)),
      isNewFirmwareUpdateUxSupported: (device, version) =>
        isNewFirmwareUpdateUxSupported(...withFirmware(device, version)),
      isAndroid: Platform.OS === "android",
      renderCounterfeitWarning,
      renderFirmwareUpdateAvailable,
      renderUnsupportedUpdate,
      renderSkipLedgerSync,
      hasExperimentalHeader,
      onOpenExperimentalSettings,
      isNewSettingsEnabled,
      counterfeitWarningEnabled,
      renderDeviceUnlockSheet,
      renderPowerOnSheet,
      renderQuitConfirmation,
    }),
    [
      osUpdateEnabled,
      hasExperimentalHeader,
      onOpenExperimentalSettings,
      counterfeitWarningEnabled,
      isNewSettingsEnabled,
    ],
  );
}
