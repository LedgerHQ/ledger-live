import React, { useMemo } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { useTranslation } from "~/context/Locale";
import { ScreenName } from "~/const";
import MarketScreen from "LLM/features/Market/screens/MarketScreen";
import { getStackNavigationConfigV4 } from "LLM/components/Navigation";
import { MarketNavigatorStackParamList } from "./Navigator";
import TransparentHeaderNavigationOptions from "~/navigation/TransparentHeaderNavigationOptions";

const Stack = createNativeStackNavigator<MarketNavigatorStackParamList>();

const options = {
  ...TransparentHeaderNavigationOptions,
  headerShown: true,
  headerRight: undefined,
  headerLeft: () => null,
} as const;

export default function MarketWalletTabNavigator() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const stackNavigationConfig = useMemo(
    () => getStackNavigationConfigV4(theme, undefined, true),
    [theme],
  );
  const marketScreenOptions = useMemo(() => ({ ...options, title: t("market.title") }), [t]);
  return (
    <Stack.Navigator screenOptions={stackNavigationConfig} initialRouteName={ScreenName.MarketList}>
      <Stack.Screen
        name={ScreenName.MarketList}
        component={MarketScreen}
        options={marketScreenOptions}
      />
    </Stack.Navigator>
  );
}
