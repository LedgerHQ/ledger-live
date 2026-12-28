import React, { useMemo } from "react";
import {
  QuitConfirmation,
  type DeviceOnboardingFlowPorts,
  type CounterfeitWarningSlotProps,
  type FirmwareUpdateAvailableSlotProps,
  type PowerOnSheetSlotProps,
  type QuitConfirmationModel,
  type UnlockSheetSlotProps,
} from "@features/flow-device-onboarding";
import {
  DeviceUnlockSheet,
  FirmwareUpdateAvailableDialog,
  PowerOnSheet,
} from "@features/flow-device-onboarding/web";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { useFeature } from "@features/platform-feature-flags";
import CounterfeitWarningDialog from "LLD/features/Onboarding/components/CounterfeitWarningDialog";
import { urls } from "~/config/urls";
import { deviceOnboardingDeviceModel } from "../utils/deviceOnboardingDeviceModel";

const setupInfoUrls = { faq: urls.faq, recoveryPhrase: urls.whatIsARecoveryPhrase };

function getContactSupportUrl(): string {
  return urls.contactSupport;
}

function renderCounterfeitWarning({
  isOpen,
  deviceModelId,
  ...props
}: CounterfeitWarningSlotProps) {
  return (
    <CounterfeitWarningDialog
      {...props}
      open={isOpen}
      deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]}
    />
  );
}

function renderFirmwareUpdateAvailable(props: FirmwareUpdateAvailableSlotProps) {
  return <FirmwareUpdateAvailableDialog {...props} />;
}

function renderDeviceUnlockSheet({ deviceModelId, deviceName }: UnlockSheetSlotProps) {
  const { productName, actionModelId } = deviceOnboardingDeviceModel(deviceModelId);
  return (
    <DeviceUnlockSheet
      isOpen
      deviceModelId={actionModelId}
      productName={productName}
      deviceName={deviceName}
    />
  );
}

function renderPowerOnSheet({ deviceModelId, deviceName, onQuit }: PowerOnSheetSlotProps) {
  const { productName, actionModelId } = deviceOnboardingDeviceModel(deviceModelId);
  return (
    <PowerOnSheet
      isOpen
      deviceModelId={actionModelId}
      productName={productName}
      deviceName={deviceName}
      suspended={false}
      onQuit={onQuit}
    />
  );
}

function renderQuitConfirmation(props: QuitConfirmationModel) {
  return <QuitConfirmation {...props} />;
}

const noop = () => undefined;
const renderNull = () => null;
const alwaysFalse = () => false;
const alwaysTrue = () => true;

/** Desktop implementation of the device onboarding flow ports. */
export function useDeviceOnboardingFlowPortsAdapter(): DeviceOnboardingFlowPorts {
  const counterfeitWarningEnabled = useFeature("lwdOnboardingCounterfeitWarning")?.enabled === true;
  const touchscreenCounterfeitWarningEnabled =
    useFeature("lwdOnboardingCounterfeitWarningTouchscreens")?.enabled === true;
  return useMemo(
    () => ({
      getDeviceModel: deviceOnboardingDeviceModel,
      getContactSupportUrl,
      setupInfoUrls,
      isBleUpdateSupported: alwaysFalse,
      isNewFirmwareUpdateUxSupported: alwaysTrue,
      isAndroid: false,
      renderCounterfeitWarning,
      renderFirmwareUpdateAvailable,
      renderUnsupportedUpdate: renderNull,
      renderSkipLedgerSync: renderNull,
      hasExperimentalHeader: false,
      onOpenExperimentalSettings: noop,
      counterfeitWarningEnabled,
      touchscreenCounterfeitWarningEnabled,
      renderDeviceUnlockSheet,
      renderPowerOnSheet,
      renderQuitConfirmation,
    }),
    [counterfeitWarningEnabled, touchscreenCounterfeitWarningEnabled],
  );
}
