import React, { useMemo } from "react";
import { useTheme } from "styled-components/native";
import { useTheme as useLumenTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ScreenName } from "~/const";
import CompletionScreen from "~/screens/SyncOnboarding/CompletionScreen";
import { SyncOnboardingStackParamList } from "./types/SyncOnboardingNavigator";
import { SyncOnboarding } from "~/screens/SyncOnboarding";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import FirmwareUpdateScreen from "~/screens/FirmwareUpdate";
import OnboardingOsUpdateScreen from "LLM/features/OsUpdate/screens/OnboardingOsUpdate";
import { NavigationHeaderBackButton } from "../NavigationHeaderBackButton";

const Stack = createNativeStackNavigator<SyncOnboardingStackParamList>();

export const SyncOnboardingNavigator = () => {
  const { colors } = useTheme();
  const { theme: lumenTheme } = useLumenTheme();
  const stackNavigatorConfig = useMemo(
    () => getStackNavigatorConfig(colors, undefined, undefined, true),
    [colors],
  );

  return (
    <Stack.Navigator
      screenOptions={{
        ...stackNavigatorConfig,
        headerShown: false,
      }}
    >
      <Stack.Screen name={ScreenName.SyncOnboardingCompanion} component={SyncOnboarding} />
      <Stack.Screen name={ScreenName.SyncOnboardingCompletion} component={CompletionScreen} />
      <Stack.Screen
        name={ScreenName.SyncOnboardingOsUpdate}
        component={OnboardingOsUpdateScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
          contentStyle: { backgroundColor: lumenTheme.colors.bg.base },
        }}
      />
      <Stack.Screen
        name={ScreenName.FirmwareUpdate}
        component={FirmwareUpdateScreen}
        options={{
          gestureEnabled: false,
          headerShown: true,
          headerTitle: () => null,
          title: "",
          headerLeft: () => <NavigationHeaderBackButton />,
          headerRight: () => null,
        }}
      />
    </Stack.Navigator>
  );
};
