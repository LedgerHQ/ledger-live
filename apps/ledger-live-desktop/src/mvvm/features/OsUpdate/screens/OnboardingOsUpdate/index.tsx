import React from "react";
import { OsUpdatePortsProvider } from "@features/flow-device-os-update";
import { OsUpdateFlow } from "@features/flow-device-os-update/web";
import {
  OnboardingOsUpdateProps,
  useOnboardingOsUpdateViewModel,
} from "./useOnboardingOsUpdateViewModel";

/** The OS update flow, opened by the early security check of a device that is not onboarded yet. */
export default function OnboardingOsUpdate(props: OnboardingOsUpdateProps) {
  const { ports, device, onClose, onReconnect } = useOnboardingOsUpdateViewModel(props);

  return (
    <OsUpdatePortsProvider ports={ports}>
      <OsUpdateFlow device={device} onClose={onClose} onReconnect={onReconnect} />
    </OsUpdatePortsProvider>
  );
}
