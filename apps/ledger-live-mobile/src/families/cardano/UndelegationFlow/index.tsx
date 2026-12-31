import React, { useMemo } from "react";
import { Platform } from "react-native";
import { useTranslation } from "~/context/Locale";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "@react-navigation/native";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import StepHeader from "~/components/StepHeader";
import { ScreenName } from "~/const";
import ConnectDevice from "./ConnectDevice";
import Summary from "./Summary";
import UndelegationValidationError from "./03-ValidationError";
import UndelegationValidationSuccess from "./03-ValidationSuccess";
import SelectDevice from "~/screens/SelectDevice";
import { CardanoUndelegationFlowParamList } from "./types";
import { useNotificationsPrompt } from "LLM/features/NotificationsPrompt";

const totalSteps = "3";

function UndelegationFlow() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { notifyFlowCompleted } = useNotificationsPrompt();
  const stackNavigationConfig = useMemo(() => getStackNavigatorConfig(colors, true), [colors]);
  return (
    <Stack.Navigator
      screenOptions={{
        ...stackNavigationConfig,
        gestureEnabled: Platform.OS === "ios",
      }}
    >
      <Stack.Screen name={ScreenName.CardanoUndelegationSummary} component={Summary} />
      <Stack.Screen
        name={ScreenName.CardanoUndelegationSelectDevice}
        component={SelectDevice}
        options={{
          headerTitle: () => (
            <StepHeader
              title={t("cardano.delegation.stepperHeader.selectDevice")}
              subtitle={t("cardano.delegation.stepperHeader.stepRange", {
                currentStep: "2",
                totalSteps,
              })}
            />
          ),
        }}
      />
      <Stack.Screen
        name={ScreenName.CardanoUndelegationConnectDevice}
        component={ConnectDevice}
        options={{
          headerLeft: undefined,
          gestureEnabled: false,
          headerTitle: () => (
            <StepHeader
              title={t("cardano.delegation.stepperHeader.connectDevice")}
              subtitle={t("cardano.delegation.stepperHeader.stepRange", {
                currentStep: "3",
                totalSteps,
              })}
            />
          ),
        }}
      />
      <Stack.Screen
        name={ScreenName.CardanoUndelegationValidationError}
        component={UndelegationValidationError}
        options={{
          headerTitle: "",
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.CardanoUndelegationValidationSuccess}
        component={UndelegationValidationSuccess}
        options={{
          headerLeft: undefined,
          headerTitle: "",
          headerRight: undefined,
          gestureEnabled: false,
        }}
        listeners={({ route }) => ({
          beforeRemove: () => {
            const { kind = "undelegate", transaction } = route.params;
            const isPreparation = transaction.mode === "voteDelegate";
            const isStakeFlow = kind === "undelegate" || kind === "claimRewards";
            if (isStakeFlow && !isPreparation) notifyFlowCompleted("stake");
          },
        })}
      />
    </Stack.Navigator>
  );
}

const options = {
  headerShown: false,
};
export { UndelegationFlow as component, options };

const Stack = createNativeStackNavigator<CardanoUndelegationFlowParamList>();
