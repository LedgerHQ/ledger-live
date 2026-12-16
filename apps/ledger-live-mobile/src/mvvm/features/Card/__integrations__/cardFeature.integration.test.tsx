import React from "react";
import { View, Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import CardNavigator from "../Navigator";
import { CARD_LANDING_TEST_IDS } from "../testIds";

jest.mock("LLM/hooks/useNavigationBarHeights", () => ({
  useAdjustedSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  useNavigationBarHeights: () => ({
    top: 0,
    bottom: 0,
    bottomBarHeight: 0,
    topBarHeight: 48,
  }),
}));

const Stack = createNativeStackNavigator();

function MockCardLiveApp() {
  return (
    <View testID={CARD_LANDING_TEST_IDS.cardLiveAppMock}>
      <Text>Card Live App</Text>
    </View>
  );
}

function CardLiveAppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={ScreenName.Card}
        component={MockCardLiveApp}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

function CardFeatureTestNavigator() {
  return (
    <Stack.Navigator initialRouteName={NavigatorName.CardTab}>
      <Stack.Screen
        name={NavigatorName.CardTab}
        component={CardNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name={NavigatorName.Card}
        component={CardLiveAppStack}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

describe("Card feature integration", () => {
  it("navigates from Landing to Card Live App when Explore cards is pressed", async () => {
    const { user } = render(<CardFeatureTestNavigator />);

    expect(screen.getByTestId(CARD_LANDING_TEST_IDS.screen)).toBeOnTheScreen();

    await user.press(screen.getByTestId(CARD_LANDING_TEST_IDS.ctas.exploreCards));

    expect(screen.getByTestId(CARD_LANDING_TEST_IDS.cardLiveAppMock)).toBeOnTheScreen();
  });

  it("navigates from Landing to Card Live App when I have a card is pressed", async () => {
    const { user } = render(<CardFeatureTestNavigator />);

    expect(screen.getByTestId(CARD_LANDING_TEST_IDS.screen)).toBeOnTheScreen();

    await user.press(screen.getByTestId(CARD_LANDING_TEST_IDS.ctas.iHaveACard));

    expect(screen.getByTestId(CARD_LANDING_TEST_IDS.cardLiveAppMock)).toBeOnTheScreen();
  });
});
