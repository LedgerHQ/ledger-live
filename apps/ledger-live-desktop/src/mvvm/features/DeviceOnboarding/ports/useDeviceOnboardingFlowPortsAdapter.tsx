import React, { useMemo } from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import {
  QuitConfirmation,
  type DeviceOnboardingFlowPorts,
  type OnboardingDevice,
  type PowerOnSheetSlotProps,
  type QuitConfirmationModel,
  type UnlockSheetSlotProps,
} from "@features/flow-device-onboarding";
import { DeviceUnlockSheet, PowerOnSheet } from "@features/flow-device-onboarding/web";
import { urls } from "~/config/urls";

function getOnboardingDeviceModel(modelId: OnboardingDevice["modelId"]) {
  const walletModelId = dmkToLedgerDeviceIdMap[modelId];
  return {
    productName: getDeviceModel(walletModelId).productName,
    actionModelId: toDeviceActionModelId(walletModelId),
  };
}

const setupInfoUrls = { faq: urls.faq, recoveryPhrase: urls.whatIsARecoveryPhrase };

function getContactSupportUrl(): string {
  return urls.contactSupport;
}

function renderDeviceUnlockSheet({ deviceModelId, deviceName }: UnlockSheetSlotProps) {
  const { productName, actionModelId } = getOnboardingDeviceModel(deviceModelId);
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
  const { productName, actionModelId } = getOnboardingDeviceModel(deviceModelId);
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
      getDeviceModel: getOnboardingDeviceModel,
      getContactSupportUrl,
      setupInfoUrls,
      isBleUpdateSupported: alwaysFalse,
      isNewFirmwareUpdateUxSupported: alwaysTrue,
      isAndroid: false,
      renderCounterfeitWarning: renderNull,
      renderFirmwareUpdateAvailable: renderNull,
      // Desktop shows the firmware offer on the checks screen, so no sheet covers the header.
      firmwareOfferCoversHeader: false,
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
