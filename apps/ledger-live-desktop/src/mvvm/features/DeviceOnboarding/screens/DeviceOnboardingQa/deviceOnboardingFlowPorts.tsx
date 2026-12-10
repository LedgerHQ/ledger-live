import React from "react";
import type { DeviceOnboardingFlowPorts } from "@features/flow-device-onboarding";
import { FirmwareUpdateAvailableDialog } from "@features/flow-device-onboarding/web";
import { deviceOnboardingDeviceModel } from "../../utils/deviceOnboardingDeviceModel";
import { previewPorts } from "./SetupPreview/previewPorts";

/**
 * The ports of the checks on desktop. Desktop connects over USB only, so the update is always
 * offered over the cable. The other slots are the preview ones.
 */
export const deviceOnboardingQaPorts: DeviceOnboardingFlowPorts = {
  ...previewPorts,
  getDeviceModel: deviceOnboardingDeviceModel,
  renderFirmwareUpdateAvailable: props => <FirmwareUpdateAvailableDialog {...props} />,
};
