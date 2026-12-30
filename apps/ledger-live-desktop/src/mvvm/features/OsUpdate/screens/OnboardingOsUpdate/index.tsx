import React from "react";
import { OsUpdatePortsProvider } from "@features/flow-device-os-update";
import { OsUpdateFlow } from "@features/flow-device-os-update/web";
import {
  OnboardingOsUpdateProps,
  useOnboardingOsUpdateViewModel,
} from "./useOnboardingOsUpdateViewModel";

export default function OnboardingOsUpdate(props: OnboardingOsUpdateProps) {
  const { ports, ...flow } = useOnboardingOsUpdateViewModel(props);

  return (
    <OsUpdatePortsProvider ports={ports}>
      <OsUpdateFlow {...flow} />
    </OsUpdatePortsProvider>
  );
}
