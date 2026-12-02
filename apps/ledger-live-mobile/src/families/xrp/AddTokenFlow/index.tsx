import React, { useMemo } from "react";
import { Platform } from "react-native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { BottomSheetModalProvider } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import {
  createLumenNativeStackNavigator,
  getStackNavigationConfigV4,
} from "LLM/components/Navigation";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { bridgeSuspenseScreenLayout } from "~/navigation/navigatorConfig";
import BalanceLimit from "./BalanceLimit";
import Confirmation from "./Confirmation";
import Review from "./Review";
import SelectToken from "./SelectToken";
import type { XrpAddTokenFlowParamList } from "./types";

const Stack = createLumenNativeStackNavigator<XrpAddTokenFlowParamList>();

const options: NativeStackNavigationOptions = {
  headerShown: false,
  presentation: "transparentModal",
  animation: "fade",
  contentStyle: { backgroundColor: "transparent" },
};

function AddTokenFlow() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const stackNavigationConfig = useMemo(() => getStackNavigationConfigV4(theme), [theme]);

  return (
    // A transparent modal needs its own sheet host: sheets from the root one ignore touches on iOS
    <BottomSheetModalProvider>
      <Stack.Navigator
        screenOptions={{
          ...stackNavigationConfig,
          gestureEnabled: Platform.OS === "ios",
        }}
        screenLayout={bridgeSuspenseScreenLayout}
      >
        <Stack.Screen
          name={ScreenName.XrpAddTokenSelectToken}
          component={SelectToken}
          options={{
            headerShown: false,
            gestureEnabled: false,
            animation: "fade",
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
        <Stack.Screen
          name={ScreenName.XrpAddTokenReview}
          component={Review}
          options={{
            title: t("xrp.addToken.steps.review.title"),
            lumenNavBar: { density: "expanded" },
          }}
        />
        <Stack.Screen
          name={ScreenName.XrpAddTokenBalanceLimit}
          component={BalanceLimit}
          options={{
            title: t("xrp.tokenSettings.balanceLimit"),
            lumenNavBar: {
              density: "expanded",
              description: t("xrp.tokenSettings.balanceLimitDescription"),
            },
          }}
        />
        <Stack.Screen
          name={ScreenName.XrpAddTokenConfirmation}
          component={Confirmation}
          options={{
            headerShown: false,
            gestureEnabled: false,
            animation: "fade",
          }}
        />
      </Stack.Navigator>
    </BottomSheetModalProvider>
  );
}

export { AddTokenFlow as component, options };
