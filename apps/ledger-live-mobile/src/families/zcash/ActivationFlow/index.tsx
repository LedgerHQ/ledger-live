import React, { useMemo } from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "@react-navigation/native";
import { useTranslation } from "~/context/Locale";
import { ScreenName } from "~/const";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import StepHeader from "~/components/StepHeader";
import { ActivationFlowProvider } from "./ActivationFlowContext";
import Birthday from "./screens/Birthday";
import Ufvk from "./screens/Ufvk";
import Device from "./screens/Device";
import Confirmation from "./screens/Confirmation";
import type { ZcashActivationFlowParamList } from "./types";

const Stack = createNativeStackNavigator<ZcashActivationFlowParamList>();

function StepTitle({ step }: Readonly<{ step: "birthday" | "ufvk" | "device" | "confirmation" }>) {
  const { t } = useTranslation();
  return <StepHeader title={t(`zcash.activation.steps.${step}`)} />;
}

const BirthdayHeader = () => <StepTitle step="birthday" />;
const UfvkHeader = () => <StepTitle step="ufvk" />;
const DeviceHeader = () => <StepTitle step="device" />;
const ConfirmationHeader = () => <StepTitle step="confirmation" />;

function ActivationFlow() {
  const { colors } = useTheme();
  const stackNavigatorConfig = useMemo(() => getStackNavigatorConfig(colors, true), [colors]);

  return (
    <ActivationFlowProvider>
      <Stack.Navigator
        screenOptions={{
          ...stackNavigatorConfig,
          gestureEnabled: Platform.OS === "ios",
        }}
      >
        <Stack.Screen
          name={ScreenName.ZcashActivationBirthday}
          component={Birthday}
          options={{ headerTitle: BirthdayHeader }}
        />
        <Stack.Screen
          name={ScreenName.ZcashActivationUfvk}
          component={Ufvk}
          options={{ headerTitle: UfvkHeader }}
        />
        <Stack.Screen
          name={ScreenName.ZcashActivationDevice}
          component={Device}
          options={{ headerTitle: DeviceHeader }}
        />
        <Stack.Screen
          name={ScreenName.ZcashActivationConfirmation}
          component={Confirmation}
          options={{
            headerTitle: ConfirmationHeader,
            headerBackVisible: false,
            headerRight: () => null,
            gestureEnabled: false,
          }}
        />
      </Stack.Navigator>
    </ActivationFlowProvider>
  );
}

const options = { headerShown: false };
export { ActivationFlow as component, options };
