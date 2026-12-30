import React from "react";
import { OsUpdatePortsProvider } from "@features/flow-device-os-update";
import { OsUpdateFlow } from "@features/flow-device-os-update/native";
import {
  useOnboardingOsUpdateViewModel,
  type OnboardingOsUpdateProps,
} from "./useOnboardingOsUpdateViewModel";

export default function OnboardingOsUpdateScreen(props: Readonly<OnboardingOsUpdateProps>) {
  const { ports, ...flow } = useOnboardingOsUpdateViewModel(props);

  if (!ports) return null;

  return (
    <OsUpdatePortsProvider ports={ports}>
      <OsUpdateFlow {...flow} />
    </OsUpdatePortsProvider>
  );
}
