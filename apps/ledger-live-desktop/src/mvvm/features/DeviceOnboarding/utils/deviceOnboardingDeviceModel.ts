import { getDeviceModel } from "@ledgerhq/devices";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import type { DeviceOnboardingFlowPorts } from "@features/flow-device-onboarding";

/** The model names and the action illustration of a device the desktop connects. */
export const deviceOnboardingDeviceModel: DeviceOnboardingFlowPorts["getDeviceModel"] = modelId => {
  const walletModelId = dmkToLedgerDeviceIdMap[modelId];
  return {
    productName: getDeviceModel(walletModelId).productName,
    actionModelId: toDeviceActionModelId(walletModelId),
  };
};
