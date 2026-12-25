import React from "react";
import type { ReactTestInstance } from "react-test-renderer";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import type { OnboardingNavigatorParamList } from "~/components/RootNavigator/types/OnboardingNavigator";
import { languages, supportedLocales } from "../../../languages";
import OnboardingStepLanguage from "./language";

const Stack = createNativeStackNavigator<OnboardingNavigatorParamList>();

// iOS exposes an accessible view as one node, so VoiceOver and XCUITest never reach its children.
// Only host views count: a composite such as Animated.View repeats the props of the view it renders.
const isInsideAccessibleView = (element: ReactTestInstance) => {
  for (let node = element.parent; node; node = node.parent) {
    if (typeof node.type === "string" && node.props.accessible === true) return true;
  }
  return false;
};

function renderLanguageStep() {
  return render(
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "none" }}>
      <Stack.Screen name={ScreenName.OnboardingLanguage} component={OnboardingStepLanguage} />
    </Stack.Navigator>,
  );
}

describe("OnboardingStepLanguage", () => {
  it("exposes every language as its own radio for VoiceOver", async () => {
    renderLanguageStep();

    for (const locale of supportedLocales) {
      const option = await screen.findByRole("radio", { name: languages[locale] });
      expect(isInsideAccessibleView(option)).toBe(false);
    }
  });

  it("marks only the current language as checked", async () => {
    renderLanguageStep();

    expect(await screen.findByTestId("language-option-en")).toBeChecked();
    expect(screen.getByTestId("language-option-fr")).not.toBeChecked();
  });
});
