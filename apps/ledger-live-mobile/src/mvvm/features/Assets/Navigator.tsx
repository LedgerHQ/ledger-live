import { track } from "@shared/analytics";
import React, { useCallback, useMemo } from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { useNavigation, useRoute } from "@react-navigation/native";
import { ScreenName } from "~/const";
import { getStackNavigationConfigV4 } from "LLM/components/Navigation";
import { AssetsNavigatorParamsList } from "./types";
import AssetsList from "./screens/AssetsList";
import { NavigationHeaderBackButton } from "~/components/NavigationHeaderBackButton";

function AssetsHeaderBackButton() {
  const navigation = useNavigation();
  const route = useRoute();

  const goBack = useCallback(() => {
    track("button_clicked", {
      button: "Back",
      page: route.name,
    });
    navigation.goBack();
  }, [navigation, route]);

  return <NavigationHeaderBackButton onPress={goBack} />;
}

export default function Navigator() {
  const { theme } = useTheme();

  const stackNavigationConfig = useMemo(
    () => ({
      ...getStackNavigationConfigV4(theme, undefined, true),
      headerLeft: AssetsHeaderBackButton,
    }),
    [theme],
  );

  return (
    <Stack.Navigator
      screenOptions={{
        ...stackNavigationConfig,
        gestureEnabled: Platform.OS === "ios",
      }}
    >
      <Stack.Screen
        name={ScreenName.AssetsList}
        component={AssetsList}
        options={{
          headerTitle: "",
          headerRight: () => null,
        }}
      />
    </Stack.Navigator>
  );
}

const Stack = createNativeStackNavigator<AssetsNavigatorParamsList>();
