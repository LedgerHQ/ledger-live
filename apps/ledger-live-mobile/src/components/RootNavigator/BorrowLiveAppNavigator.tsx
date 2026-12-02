import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useMemo } from "react";
import { useTheme } from "styled-components/native";
import { NavigatorName, ScreenName } from "~/const";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import { BorrowLiveAppNavigatorParamList } from "./types/BorrowLiveAppNavigator";
import { BorrowLiveAppWrapper } from "LLM/features/Borrow";
import { BorrowInfoBottomSheet } from "LLM/features/Borrow/components/BorrowInfoBottomSheet";
import { BorrowErrorBottomSheet } from "LLM/features/Borrow/components/BorrowErrorBottomSheet";
import type { BorrowSwapNavigationParams } from "@ledgerhq/live-common/wallet-api/Borrow/types";
import type { DefaultAccountSwapParamList } from "~/screens/Swap/types";
import { navigateToSwapTab } from "~/screens/Swap/navigation/navigateToSwapTab";
import type { BaseComposite, BaseNavigation, StackNavigatorProps } from "./types/helpers";

const Stack = createNativeStackNavigator<BorrowLiveAppNavigatorParamList>();

type NavigationProps = BaseComposite<
  StackNavigatorProps<BorrowLiveAppNavigatorParamList, ScreenName.Borrow>
>;

type BorrowNavigation = NavigationProp<ParamListBase>;

const BORROW_ROOT_PARAMS: BorrowLiveAppNavigatorParamList[ScreenName.Borrow] = {
  action: undefined,
  intent: undefined,
  collateralCurrencyId: undefined,
  loanCurrencyId: undefined,
  source: undefined,
  openId: undefined,
};

const Borrow = (props: NavigationProps) => {
  const paramAction = props.route.params?.action;
  const navigation: BorrowNavigation = props.navigation as unknown as BorrowNavigation;
  const baseNavigation = useNavigation<BaseNavigation>();

  const triggerGoBackAction = useCallback(() => {
    navigation.navigate(NavigatorName.Borrow, {
      screen: ScreenName.Borrow,
      params: {
        ...props.route.params,
        action: "go-back",
      },
    });
  }, [navigation, props.route.params]);

  const clearDeepLink = useCallback(() => {
    navigation.setParams({ action: undefined });
  }, [navigation]);

  const goBackNative = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    // If there is no previous native screen, stay in Borrow and let the app reload its root step.
    navigation.navigate(NavigatorName.Borrow, {
      screen: ScreenName.Borrow,
      params: BORROW_ROOT_PARAMS,
    });
  }, [navigation]);

  const goToSwap = useCallback(
    (swapParams: BorrowSwapNavigationParams) => {
      const params: DefaultAccountSwapParamList = {
        ...swapParams,
        fromPath: ScreenName.Borrow,
      };

      navigateToSwapTab({ navigation: baseNavigation, params });
    },
    [baseNavigation],
  );

  useEffect(() => {
    if (!paramAction || paramAction === "go-back") {
      return;
    }

    console.warn(`BorrowLiveAppNavigator: No route for action "${paramAction}"`);
    clearDeepLink();
  }, [clearDeepLink, paramAction]);

  return (
    <>
      <BorrowLiveAppWrapper
        key={props.route.params?.openId}
        action={paramAction}
        entryParams={props.route.params}
        onNativeGoBack={goBackNative}
        onActionHandled={clearDeepLink}
        onWalletApiGoBack={triggerGoBackAction}
        onWalletApiGoToSwap={goToSwap}
      />
      <BorrowInfoBottomSheet />
      <BorrowErrorBottomSheet />
    </>
  );
};

export default function BorrowLiveAppNavigator() {
  const { colors } = useTheme();
  const stackNavigationConfig = useMemo(() => getStackNavigatorConfig(colors, true), [colors]);

  return (
    <Stack.Navigator screenOptions={{ ...stackNavigationConfig }}>
      <Stack.Screen name={ScreenName.Borrow} component={Borrow} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}
