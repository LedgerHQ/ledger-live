import React from "react";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import { AllowManagerDialog, AppsRestoreDialog } from "@features/flow-device-onboarding/web";
import type { DeviceOnboardingSessionDevice } from "@features/platform-device-onboarding";
import type { FirmwareUpdateWithAppsRestore } from "../hooks/useFirmwareUpdateWithAppsRestore";
import { useKnownSessionDevice } from "../hooks/useKnownSessionDevice";
import { deviceOnboardingDeviceModel } from "../utils/deviceOnboardingDeviceModel";

type DeviceOnboardingUpdateDialogsProps = Readonly<{
  sessionDevice: DeviceOnboardingSessionDevice | null;
  updateFlow: FirmwareUpdateWithAppsRestore;
}>;

/**
 * The dialogs of the OS update flow: the allow manager and the apps restore. The screen that runs
 * the update mounts them, as the mobile firmware update screen does.
 */
export function DeviceOnboardingUpdateDialogs({
  sessionDevice,
  updateFlow,
}: DeviceOnboardingUpdateDialogsProps) {
  const device = useKnownSessionDevice(sessionDevice);
  const deviceModel = device
    ? deviceOnboardingDeviceModel(device.modelId as DeviceModelId)
    : { productName: "", actionModelId: null };

  const restoreOpen =
    updateFlow.phase === "restoring" ||
    updateFlow.phase === "reconnecting" ||
    (updateFlow.phase === "listing" && (updateFlow.isLocked || updateFlow.listingError !== null));
  const listing = updateFlow.phase === "listing";
  // A locked device must be unlocked and retried first: the manager prompt cannot be answered then.
  const allowManagerOpen =
    updateFlow.isAllowManagerOpen && !updateFlow.isLocked && updateFlow.listingError === null;

  return (
    <>
      <AllowManagerDialog
        isOpen={allowManagerOpen}
        deviceModel={deviceModel}
        deviceName={device?.name ?? ""}
        onClose={listing ? updateFlow.cancel : undefined}
      />
      <AppsRestoreDialog
        isOpen={restoreOpen}
        suspended={allowManagerOpen}
        productName={deviceModel.productName}
        apps={updateFlow.apps}
        isLocked={updateFlow.isLocked}
        error={updateFlow.listingError ?? updateFlow.restoreError}
        onRetry={updateFlow.retry}
        onCancel={listing ? updateFlow.cancel : undefined}
      />
    </>
  );
}
