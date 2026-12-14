import React from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  RecoverRestoreScreen,
  type RecoverRestoreWebScreenProps,
} from "@features/flow-device-onboarding/web";
import { useRecoverRestoreContinue } from "../../hooks/useRecoverRestoreContinue";

type Props = Readonly<{
  device: Device | null;
  deviceType: RecoverRestoreWebScreenProps["deviceType"];
  deviceVersions: RecoverRestoreWebScreenProps["deviceVersions"];
  onClose: () => void;
}>;

export function RecoverRestore({ device, deviceType, deviceVersions, onClose }: Props) {
  const onContinue = useRecoverRestoreContinue(device);

  return (
    <RecoverRestoreScreen
      deviceType={deviceType}
      deviceVersions={deviceVersions}
      onClose={onClose}
      onContinue={onContinue}
    />
  );
}
