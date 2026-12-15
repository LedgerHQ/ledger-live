import React from "react";
import { useNavigation } from "@react-navigation/native";
import { IconsLegacy, Alert, Flex } from "@ledgerhq/native-ui";
import SettingsRow from "~/components/SettingsRow";
import { ScreenName } from "~/const";

import ReadOnlyModeRow from "./ReadOnlyModeRow";
import AnalyticsConsoleRow from "./AnalyticsConsoleRow";
import ThemeToggleRow from "./ThemeToggleRow";
import JsThreadMonitorRow from "./JsThreadMonitorRow";
import CountervaluesStagingRow from "./CountervaluesStagingRow";
import SkipLock from "~/components/behaviour/SkipLock";
import SettingsNavigationScrollView from "../../SettingsNavigationScrollView";
import MockModeRow from "../../General/MockModeRow";
import HasOrderedNanoRow from "./HasOrderedNanoRow";
import { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import ResetOnboardingStateRow from "./ResetOnboardingStateRow";
import { DeviceSimulationToolRow } from "LLM/features/Settings/sections/debug/DeviceSimulationTool/DeviceSimulationToolRow";
import SkipOnboardingRow from "./SkipOnboardingRow";
import { RecoverUpsellRow } from "./RecoverUpsellRow";

export default function Configuration() {
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();

  return (
    <SettingsNavigationScrollView>
      <SettingsRow
        title="Feature flags"
        desc="Read and override any remote settings."
        iconLeft={<IconsLegacy.ChartNetworkMedium size={32} color="black" />}
        onPress={() => navigation.navigate(ScreenName.DebugFeatureFlags)}
      />
      <SettingsRow
        title="Environment variables"
        desc="Read and override any local settings."
        iconLeft={<IconsLegacy.MobileMedium size={32} color="black" />}
        onPress={() => navigation.navigate(ScreenName.DebugEnv)}
      />
      <DeviceSimulationToolRow />
      <Flex p={6}>
        <Alert type={"info"} title={"Quick toggles for common settings."} />
      </Flex>
      <ResetOnboardingStateRow />
      <SkipOnboardingRow />
      <RecoverUpsellRow />
      <ReadOnlyModeRow />
      <HasOrderedNanoRow />
      <MockModeRow />
      <AnalyticsConsoleRow />
      <ThemeToggleRow />
      <JsThreadMonitorRow />
      <CountervaluesStagingRow />
      <SkipLock />
    </SettingsNavigationScrollView>
  );
}
