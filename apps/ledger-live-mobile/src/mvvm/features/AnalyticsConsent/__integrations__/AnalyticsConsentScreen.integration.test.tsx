import { track } from "@shared/analytics";
import React from "react";
import { Linking, Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { type NavigatorScreenParams } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";
import * as analytics from "~/analytics";
import { i18n } from "~/context/Locale";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type {
  AnalyticsOptInPromptNavigatorParamList,
  EntryPoint,
} from "~/components/RootNavigator/types/AnalyticsOptInPromptNavigator";
import AnalyticsConsentScreen from "../screens/AnalyticsConsentScreen";

type TestStackParamList = {
  AnalyticsConsent: { entryPoint: EntryPoint };
  [NavigatorName.AnalyticsOptInPrompt]: NavigatorScreenParams<AnalyticsOptInPromptNavigatorParamList>;
  [NavigatorName.Base]: NavigatorScreenParams<BaseNavigatorStackParamList>;
};

const Stack = createNativeStackNavigator<TestStackParamList>();

const [, privacyPolicyLabel] = i18n.t("analyticsConsent.privacyPolicy").split(/<\/?PrivacyPolicy>/);

function SetPreferencesScreen() {
  return <Text>{ScreenName.AnalyticsOptInPromptDetails}</Text>;
}

function PortfolioScreen() {
  return <Text>Portfolio</Text>;
}

function renderScreen() {
  return render(
    <NotificationsPromptProvider>
      <Stack.Navigator
        initialRouteName="AnalyticsConsent"
        screenOptions={{ headerShown: false, animation: "none" }}
      >
        <Stack.Screen
          name="AnalyticsConsent"
          component={AnalyticsConsentScreen}
          initialParams={{ entryPoint: "Portfolio" }}
        />
        <Stack.Screen name={NavigatorName.AnalyticsOptInPrompt} component={SetPreferencesScreen} />
        <Stack.Screen name={NavigatorName.Base} component={PortfolioScreen} />
      </Stack.Navigator>
    </NotificationsPromptProvider>,
  );
}

describe("AnalyticsConsentScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should enable analytics and recommendations and track when the accept button is pressed", async () => {
    const { user, store } = renderScreen();

    await user.press(screen.getByRole("button", { name: i18n.t("analyticsConsent.acceptCTA") }));

    expect(store.getState().settingsPrivacy.analytics).toBe(true);
    expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(true);
    expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "Accept All",
        flow: "consent existing users",
        page: "Analytics Consent",
      },
      { mandatory: true },
    );
    expect(analytics.updateIdentify).toHaveBeenCalledTimes(1);
  });

  it("should disable analytics and recommendations and track when the refuse button is pressed", async () => {
    const { user, store } = renderScreen();

    await user.press(screen.getByRole("button", { name: i18n.t("analyticsConsent.refuseCTA") }));

    expect(store.getState().settingsPrivacy.analytics).toBe(false);
    expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(false);
    expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "Refuse All",
        flow: "consent existing users",
        page: "Analytics Consent",
      },
      { mandatory: true },
    );
    expect(analytics.updateIdentify).toHaveBeenCalledTimes(1);
  });

  it("should track Set Preferences when the link is pressed", async () => {
    const { user } = renderScreen();

    await user.press(screen.getByText(i18n.t("analyticsConsent.setPreferencesCTA")));

    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "Set Preferences",
        flow: "consent existing users",
        page: "Analytics Consent",
      },
      { mandatory: true },
    );
  });

  it("should open the privacy policy URL and track when the privacy policy link is pressed", async () => {
    const openURLSpy = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { user } = renderScreen();

    await user.press(screen.getByText(privacyPolicyLabel));

    expect(openURLSpy).toHaveBeenCalledWith(expect.stringContaining("privacy-policy"));
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "Privacy policy",
        flow: "consent existing users",
      },
      { mandatory: true },
    );

    openURLSpy.mockRestore();
  });
});
