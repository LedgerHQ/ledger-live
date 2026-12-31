import { track } from "@shared/analytics";
import React, { useCallback, useMemo } from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "styled-components/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import type { NetworkBasedAddAccountNavigator } from "LLM/features/Accounts/screens/AddAccount/types";
import ScanDeviceAccounts from "LLM/features/Accounts/screens/ScanDeviceAccounts";
import AddAccountOnExecutor from "./screens/AddAccountOnExecutor";
import { NavigationHeaderBackButton } from "~/components/NavigationHeaderBackButton";
import AddAccountsSuccess from "./screens/AddAccountSuccess";
import AddAccountsWarning from "./screens/AddAccountWarning";
import NoAssociatedAccountsView from "./screens/NoAssociatedAccountsView";
import CantonOnboardNavigator from "~/families/canton/Onboard/Onboard";
import { component as AleoAddAccountNavigator } from "~/families/aleo/AddAccountFlow/AddAccountNavigator";
import CloseWithConfirmation from "LLM/components/CloseWithConfirmation";
import {
  BaseComposite,
  StackNavigatorNavigation,
  StackNavigatorProps,
} from "~/components/RootNavigator/types/helpers";

import useAnalytics from "LLM/hooks/useAnalytics";
import { AddAccountsNavigatorParamList } from "~/components/RootNavigator/types/AddAccountsNavigator";
import { AnalyticContexts } from "LLM/hooks/useAnalytics/enums";
import TransparentHeaderNavigationOptions from "~/navigation/TransparentHeaderNavigationOptions";
import { failOperation } from "@shared/observability-operations";
import { ADD_ACCOUNT_OPERATION } from "./constants";
import { useAnimateExitAfterExecutor } from "./useAnimateExitAfterExecutor";
import {
  LEGACY_ADD_ACCOUNT_FLOW,
  NEW_ADD_ACCOUNT_FLOW,
  addAccountFlowOf,
  type AddAccountFlowKind,
} from "~/analytics/addAccountFlow";

const closeButton = (onClose: () => void) => <CloseWithConfirmation onClose={onClose} />;

type NavigationProps = BaseComposite<
  StackNavigatorProps<AddAccountsNavigatorParamList, NavigatorName.AddAccounts>
>;
export default function Navigator() {
  const { colors } = useTheme();
  const route = useRoute<NavigationProps["route"]>();
  const navigation = useNavigation<StackNavigatorNavigation<AddAccountsNavigatorParamList>>();

  const { analyticsMetadata } = useAnalytics(AnalyticContexts.AddAccounts);
  useAnimateExitAfterExecutor(navigation, route);

  const exitProcess = useCallback(() => {
    const rootParent = navigation.getParent();
    if (rootParent) {
      // Navigate to the first route instead of replace to ensure proper screen lifecycle
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rootParent.navigate(rootParent.getState().routeNames[0] as any);
    }
  }, [navigation]);

  const closeWithFlow = useCallback(
    (addAccountFlow: AddAccountFlowKind, screen: string = route.name) => {
      track("button_clicked", { button: "Close", screen, addAccountFlow });
      exitProcess();
    },
    [route, exitProcess],
  );

  const onClose = useCallback(() => closeWithFlow(LEGACY_ADD_ACCOUNT_FLOW), [closeWithFlow]);

  const onExitScanDeviceAccounts = useCallback(() => {
    const clickMetadata = analyticsMetadata[ScreenName.ScanDeviceAccounts]?.onClose;
    track(clickMetadata?.eventName, clickMetadata?.payload);
    failOperation(ADD_ACCOUNT_OPERATION, "ABANDONED", { attributes: { trigger: "close" } });
    exitProcess();
  }, [exitProcess, analyticsMetadata]);

  const onBackScanDeviceAccounts = useCallback(() => {
    const clickMetadata = analyticsMetadata[ScreenName.ScanDeviceAccounts]?.onBack;
    track(clickMetadata?.eventName, clickMetadata?.payload);
    failOperation(ADD_ACCOUNT_OPERATION, "ABANDONED", { attributes: { trigger: "back" } });
    navigation.goBack();
  }, [navigation, analyticsMetadata]);

  const stackNavigationConfig = useMemo(() => getStackNavigatorConfig(colors, true), [colors]);

  const screenOptions = useCallback(
    ({ route: screenRoute }: { route: { name: string; params?: object } }) => ({
      ...stackNavigationConfig,
      gestureEnabled: Platform.OS === "ios",
      headerRight: () =>
        closeButton(() =>
          screenRoute.name === ScreenName.AddAccountOnExecutor
            ? closeWithFlow(NEW_ADD_ACCOUNT_FLOW, screenRoute.name)
            : closeWithFlow(addAccountFlowOf(screenRoute.params)),
        ),
    }),
    [stackNavigationConfig, closeWithFlow],
  );

  const onPressBack = useCallback(() => {
    track("button_clicked", {
      button: "Back",
      page: route.name,
      addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
    });
    navigation.goBack();
  }, [route, navigation]);

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {/* Scan accounts from device */}
      <Stack.Screen
        name={ScreenName.ScanDeviceAccounts}
        component={ScanDeviceAccounts}
        options={{
          ...TransparentHeaderNavigationOptions,
          headerRight: () => <CloseWithConfirmation onClose={onExitScanDeviceAccounts} />,
          headerLeft: () => <NavigationHeaderBackButton onPress={onBackScanDeviceAccounts} />,
        }}
      />
      <Stack.Screen
        name={ScreenName.AddAccountOnExecutor}
        component={AddAccountOnExecutor}
        options={{
          ...TransparentHeaderNavigationOptions,
          headerLeft: () => null,
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
      <Stack.Screen
        name={ScreenName.CantonOnboardAccount}
        component={CantonOnboardNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name={ScreenName.AleoAddAccount}
        component={AleoAddAccountNavigator}
        options={{ headerShown: false }}
        initialParams={{ onCloseNavigation: onClose }}
      />
      <Stack.Screen
        name={ScreenName.AddAccountsSuccess}
        component={AddAccountsSuccess}
        options={{
          ...TransparentHeaderNavigationOptions,
          headerLeft: () => null,
        }}
        initialParams={{
          onCloseNavigation: onClose,
        }}
      />
      <Stack.Screen
        name={ScreenName.AddAccountsWarning}
        component={AddAccountsWarning}
        options={{
          ...TransparentHeaderNavigationOptions,
          headerLeft: () => null,
        }}
        initialParams={{
          onCloseNavigation: onClose,
        }}
      />
      <Stack.Screen
        name={ScreenName.NoAssociatedAccounts}
        component={NoAssociatedAccountsView}
        options={{
          ...TransparentHeaderNavigationOptions,
          headerLeft: () => <NavigationHeaderBackButton onPress={onPressBack} />,
        }}
        initialParams={{
          onCloseNavigation: onClose,
        }}
      />
    </Stack.Navigator>
  );
}

const Stack = createNativeStackNavigator<NetworkBasedAddAccountNavigator>();
