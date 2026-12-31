import React from "react";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import { Button, DialogBody, DialogFooter, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { useTranslation } from "react-i18next";
import {
  AllowManagerDialog,
  AppsRestoreDialog,
  DeviceUnlockSheet,
  FunnelDialog,
} from "@features/flow-device-onboarding/web";
import type { DeviceOnboardingSessionDevice } from "@features/platform-device-onboarding";
import OnboardingOsUpdate from "LLD/features/OsUpdate/screens/OnboardingOsUpdate";
import type { FirmwareUpdateHandoverAdapter } from "../hooks/useFirmwareUpdateHandoverAdapter";
import { useKnownSessionDevice } from "../hooks/useKnownSessionDevice";
import { deviceOnboardingDeviceModel } from "../utils/deviceOnboardingDeviceModel";

type DeviceOnboardingUpdateDialogsProps = Readonly<{
  sessionDevice: DeviceOnboardingSessionDevice | null;
  updateFlow: FirmwareUpdateHandoverAdapter["updateFlow"];
}>;

function UpdateBlockedDialog({
  reason,
  onClose,
}: Extract<DeviceOnboardingUpdateDialogsProps["updateFlow"], { phase: "blocked" }>) {
  const { t } = useTranslation();
  const multiple = reason === "multipleDevices";
  const title = multiple
    ? t("deviceOnboarding.osUpdate.multipleDevices")
    : t("deviceOnboarding.osUpdate.unsupported");
  return (
    <FunnelDialog isOpen onClose={onClose} ariaLabel={title}>
      <DialogHeader density="compact" onClose={onClose} />
      <DialogBody className="flex flex-col items-center gap-8 px-24 text-center">
        <h2 className="heading-4-semi-bold text-base">{title}</h2>
        <p className="body-2 text-muted">
          {multiple
            ? t("deviceOnboarding.osUpdate.multipleDevicesDescription")
            : t("deviceOnboarding.osUpdate.unsupportedDescription")}
        </p>
      </DialogBody>
      <DialogFooter className="p-24">
        <Button appearance="base" size="lg" isFull onClick={onClose}>
          {t("common.back")}
        </Button>
      </DialogFooter>
    </FunnelDialog>
  );
}

export function DeviceOnboardingUpdateDialogs({
  sessionDevice,
  updateFlow,
}: DeviceOnboardingUpdateDialogsProps) {
  const device = useKnownSessionDevice(sessionDevice);
  const deviceModel = device
    ? deviceOnboardingDeviceModel(device.modelId as DeviceModelId)
    : { productName: "", actionModelId: null };

  if (updateFlow.phase === "osUpdate") return <OnboardingOsUpdate {...updateFlow.props} />;
  if (updateFlow.phase === "blocked") return <UpdateBlockedDialog {...updateFlow} />;
  if (updateFlow.phase === "unlock") {
    return (
      <DeviceUnlockSheet
        isOpen
        onClose={updateFlow.onClose}
        deviceModelId={deviceModel.actionModelId}
        productName={deviceModel.productName}
        deviceName={device?.name ?? ""}
      />
    );
  }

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
