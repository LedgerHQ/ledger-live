import React, { useMemo } from "react";
import {
  QuitConfirmation,
  type DeviceOnboardingFlowPorts,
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
import { urls } from "~/config/urls";
import { deviceOnboardingDeviceModel } from "../utils/deviceOnboardingDeviceModel";

const setupInfoUrls = { faq: urls.faq, recoveryPhrase: urls.whatIsARecoveryPhrase };

function getContactSupportUrl(): string {
  return urls.contactSupport;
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
  return useMemo(
    () => ({
      getDeviceModel: deviceOnboardingDeviceModel,
      getContactSupportUrl,
      setupInfoUrls,
      isBleUpdateSupported: alwaysFalse,
      isNewFirmwareUpdateUxSupported: alwaysTrue,
      isAndroid: false,
      renderCounterfeitWarning: renderNull,
      renderFirmwareUpdateAvailable,
      renderUnsupportedUpdate: renderNull,
      renderSkipLedgerSync: renderNull,
      hasExperimentalHeader: false,
      onOpenExperimentalSettings: noop,
      counterfeitWarningEnabled: false,
      renderDeviceUnlockSheet,
      renderPowerOnSheet,
      renderQuitConfirmation,
    }),
    [],
  );
}
