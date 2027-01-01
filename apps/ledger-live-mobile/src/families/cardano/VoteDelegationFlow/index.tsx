import { useTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useMemo } from "react";
import { Platform } from "react-native";
import StepHeader from "~/components/StepHeader";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { bridgeSuspenseScreenLayout, getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import SelectDevice from "~/screens/SelectDevice";
import ConnectDevice from "./ConnectDevice";
import Review from "./Review";
import SelectDRep from "./SelectDRep";
import Target from "./Target";
import ValidationError from "./ValidationError";
import ValidationSuccess from "./ValidationSuccess";
import type { CardanoVoteDelegationFlowParamList } from "./types";

const Stack = createNativeStackNavigator<CardanoVoteDelegationFlowParamList>();

const TOTAL_STEPS = 4;

const options = { headerShown: false };

const renderStepHeader = (title: string, subtitle: string) => () => (
  <StepHeader title={title} subtitle={subtitle} />
);

function VoteDelegationFlow() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const stackNavigationConfig = useMemo(() => getStackNavigatorConfig(colors, true), [colors]);

  const stepHeader = (title: string, currentStep: number) =>
    renderStepHeader(
      title,
      t("cardano.delegation.stepperHeader.stepRange", { currentStep, totalSteps: TOTAL_STEPS }),
    );

  return (
    <Stack.Navigator
      screenOptions={{ ...stackNavigationConfig, gestureEnabled: Platform.OS === "ios" }}
      screenLayout={bridgeSuspenseScreenLayout}
    >
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationTarget}
        component={Target}
        options={{ headerTitle: stepHeader(t("cardano.voteDelegation.flow.target.title"), 1) }}
      />
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationDRep}
        component={SelectDRep}
        options={{ headerTitle: stepHeader(t("cardano.voteDelegation.flow.dRep.title"), 1) }}
      />
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationReview}
        component={Review}
        options={{ headerTitle: stepHeader(t("cardano.voteDelegation.flow.review.title"), 2) }}
      />
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationSelectDevice}
        component={SelectDevice}
        options={{ headerTitle: stepHeader(t("cardano.delegation.stepperHeader.selectDevice"), 3) }}
      />
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationConnectDevice}
        component={ConnectDevice}
        options={{
          headerLeft: undefined,
          gestureEnabled: false,
          headerTitle: stepHeader(t("cardano.delegation.stepperHeader.connectDevice"), 4),
        }}
      />
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationValidationError}
        component={ValidationError}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name={ScreenName.CardanoVoteDelegationValidationSuccess}
        component={ValidationSuccess}
        options={{ headerShown: false, gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
}

export { VoteDelegationFlow as component, options };
