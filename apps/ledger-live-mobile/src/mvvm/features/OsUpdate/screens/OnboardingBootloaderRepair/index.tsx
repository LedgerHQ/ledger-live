import React from "react";
import { OsUpdatePortsProvider } from "@features/flow-device-os-update";
import { OsUpdateFlow } from "@features/flow-device-os-update/native";
import type { BaseOnboardingNavigatorParamList } from "~/components/RootNavigator/types/BaseOnboardingNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { ScreenName } from "~/const";
import { useOnboardingBootloaderRepairViewModel } from "./useOnboardingBootloaderRepairViewModel";

type Props = StackNavigatorProps<BaseOnboardingNavigatorParamList, ScreenName.OsUpdate>;

/** The OS update flow opened from a screen of the onboarding, which it gives back to once done. */
export default function OnboardingBootloaderRepairScreen(props: Props) {
  const { ports, device, mode, leave } = useOnboardingBootloaderRepairViewModel(props);

  if (!ports) return null;

  return (
    <OsUpdatePortsProvider ports={ports}>
      <OsUpdateFlow device={device} mode={mode} onClose={leave} onReconnect={leave} />
    </OsUpdatePortsProvider>
  );
}
