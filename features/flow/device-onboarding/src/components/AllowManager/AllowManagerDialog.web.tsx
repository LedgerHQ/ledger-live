import React from "react";
import { DeviceActionContent } from "@features/platform-device-action-content";
import type { OnboardingDeviceModel } from "../../model/ports";
import { useAllowManagerCopy } from "../../copy/useAllowManagerCopy";
import { ChecksDialog } from "../ChecksDrawers/ChecksDialog";

export type AllowManagerDialogProps = Readonly<{
  isOpen: boolean;
  deviceModel: OnboardingDeviceModel;
  deviceName: string;
  /** Given only where the user may leave, as while listing the apps. */
  onClose?: () => void;
}>;

/** Asks the user to allow the manager on the device, before the apps can be listed or restored. */
export function AllowManagerDialog({
  isOpen,
  deviceModel,
  deviceName,
  onClose,
}: AllowManagerDialogProps) {
  const copy = useAllowManagerCopy(deviceModel.productName);

  return (
    <ChecksDialog
      isOpen={isOpen}
      ariaLabel={copy.title}
      testID="allow-manager-dialog"
      onDismiss={onClose}
      onHeaderClosePressed={onClose}
      hideHeader={onClose === undefined}
    >
      <DeviceActionContent
        action="continue"
        deviceModelId={deviceModel.actionModelId}
        deviceName={deviceName}
        title={copy.title}
        description={copy.description}
      />
    </ChecksDialog>
  );
}
