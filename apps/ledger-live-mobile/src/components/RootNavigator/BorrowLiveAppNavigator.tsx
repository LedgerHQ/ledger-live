import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useCallback, useMemo, useState } from "react";
import { useTheme } from "styled-components/native";
import { createBorrowOpenId, resolveBorrowSession } from "@features/platform-borrow";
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
};

const Borrow = (props: NavigationProps) => {
  const paramAction = props.route.params?.action;
  const navigation: BorrowNavigation = props.navigation as unknown as BorrowNavigation;
  const baseNavigation = useNavigation<BaseNavigation>();
  const [session, setSession] = useState(() => resolveBorrowSession(undefined, props.route.params));
  const currentSession = resolveBorrowSession(session, props.route.params);
  if (currentSession !== session) setSession(currentSession);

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
      params: { ...BORROW_ROOT_PARAMS, openId: createBorrowOpenId() },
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

  return (
    <>
      <BorrowLiveAppWrapper
        key={currentSession.openId}
        action={paramAction}
        entry={currentSession.entry}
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
