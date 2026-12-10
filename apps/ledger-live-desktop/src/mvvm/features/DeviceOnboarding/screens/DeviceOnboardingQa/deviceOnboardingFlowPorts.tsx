import React from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import type { DeviceOnboardingFlowPorts } from "@features/flow-device-onboarding";
import { FirmwareUpdateAvailableDialog } from "@features/flow-device-onboarding/web";
import { previewPorts } from "./SetupPreview/previewPorts";

/**
 * The ports of the checks on desktop. Desktop connects over USB only, so the update is always
 * offered over the cable. The other slots are the preview ones.
 */
export const deviceOnboardingQaPorts: DeviceOnboardingFlowPorts = {
  ...previewPorts,
  getDeviceModel: modelId => {
    const walletModelId = dmkToLedgerDeviceIdMap[modelId];
    return {
      productName: getDeviceModel(walletModelId).productName,
      actionModelId: toDeviceActionModelId(walletModelId),
    };
  },
  renderFirmwareUpdateAvailable: props => <FirmwareUpdateAvailableDialog {...props} />,
};
