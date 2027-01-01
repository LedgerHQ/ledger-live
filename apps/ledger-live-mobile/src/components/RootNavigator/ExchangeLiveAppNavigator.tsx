import React, { useMemo } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "styled-components/native";
import { findCryptoCurrencyByKeyword } from "@domain/entity-currency-crypto";
import { BUY_SELL_UI_APP_ID } from "@ledgerhq/live-common/wallet-api/constants";
import { useFeature } from "@features/platform-feature-flags";
import { ScreenName } from "~/const";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import { useTranslation } from "~/context/Locale";
import styles from "~/navigation/styles";
import type { PtxNavigatorParamList } from "./types/PtxNavigator";
import type { StackNavigatorProps } from "./types/helpers";
import { PtxScreen } from "~/screens/PTX";

const Stack = createNativeStackNavigator<PtxNavigatorParamList>();

const createExchangeScreen =
  (screenName: ScreenName.ExchangeBuy | ScreenName.ExchangeSell) =>
  (
    props: StackNavigatorProps<
      PtxNavigatorParamList,
      ScreenName.ExchangeBuy | ScreenName.ExchangeSell
    >,
  ) => {
    const buySellUiFlag = useFeature("buySellUi");
    const { t } = useTranslation();
    const defaultPlatform = buySellUiFlag?.params?.manifestId || BUY_SELL_UI_APP_ID;
    const {
      account,
      defaultAccountId,
      currency,
      defaultCurrencyId,
      goToURL,
      lastScreen,
      platform,
      referrer,
      mode,
      returnToPreviousScreenOnClose,
      goBackOnAccountRequestCancel,
    } = props.route.params || {};
    const resolvedCurrency = currency
      ? findCryptoCurrencyByKeyword(currency)?.id
      : defaultCurrencyId;
    return (
      <PtxScreen
        {...props}
        config={{
          screen: screenName,
          btnText: t("common.quote"),
          returnToPreviousScreenOnClose,
        }}
        route={{
          ...props.route,
          params: {
            account: defaultAccountId ?? account,
            currency: resolvedCurrency,
            goToURL,
            lastScreen,
            platform: platform || defaultPlatform,
            referrer: referrer,
            mode,
            goBackOnAccountRequestCancel,
          },
        }}
      />
    );
  };

const ExchangeBuy = createExchangeScreen(ScreenName.ExchangeBuy);
const ExchangeSell = createExchangeScreen(ScreenName.ExchangeSell);

export default function ExchangeLiveAppNavigator() {
  const { colors } = useTheme();

  const stackNavigationConfig = useMemo(() => getStackNavigatorConfig(colors, true), [colors]);

  return (
    <Stack.Navigator {...stackNavigationConfig}>
      <Stack.Screen
        name={ScreenName.ExchangeBuy}
        options={{
          headerStyle: styles.headerNoShadow,
          title: "",
        }}
        initialParams={{ mode: "onRamp" }}
      >
        {props => <ExchangeBuy {...props} />}
      </Stack.Screen>

      <Stack.Screen
        name={ScreenName.ExchangeSell}
        options={{
          headerStyle: styles.headerNoShadow,
        }}
        initialParams={{ mode: "offRamp" }}
      >
        {props => <ExchangeSell {...props} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
