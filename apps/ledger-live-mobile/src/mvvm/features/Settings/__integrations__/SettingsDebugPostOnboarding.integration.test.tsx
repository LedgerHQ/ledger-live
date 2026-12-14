import React from "react";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { DeviceModelId } from "@ledgerhq/devices";
import { onboardingDateSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { render, screen, waitFor, within, withFlagOverrides } from "@tests/test-renderer";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";
import { NavigatorName, ScreenName } from "~/const";
import PostOnboardingProviderWrapped from "~/logic/postOnboarding/PostOnboardingProviderWrapped";
import { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";
import { PostOnboardingToolScreen } from "../sections/debug/PostOnboardingTool/PostOnboardingToolScreen";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));

const PROTECT_ID = "protect-simu";

type TestStackParamList = {
  [ScreenName.DebugPostOnboarding]: undefined;
  [NavigatorName.Base]: undefined;
  [NavigatorName.Main]: undefined;
};

const Stack = createNativeStackNavigator<TestStackParamList>();

function ToolWithPostOnboardingProvider() {
  return (
    <PostOnboardingProviderWrapped>
      <PostOnboardingToolScreen />
    </PostOnboardingProviderWrapped>
  );
}

function BaseNavigatorScreen() {
  return <Text>Base navigator</Text>;
}

function MainNavigatorScreen() {
  return <Text>Main navigator</Text>;
}

function renderTool() {
  return render(
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "none" }}>
      <Stack.Screen
        name={ScreenName.DebugPostOnboarding}
        component={ToolWithPostOnboardingProvider}
      />
      <Stack.Screen name={NavigatorName.Base} component={BaseNavigatorScreen} />
      <Stack.Screen name={NavigatorName.Main} component={MainNavigatorScreen} />
    </Stack.Navigator>,
    {
      overrideInitialState: state => {
        const flagged = withFlagOverrides({
          protectServicesMobile: { enabled: true, params: { protectId: PROTECT_ID } },
        })(state);
        return {
          ...flagged,
          postOnboarding: {
            ...flagged.postOnboarding,
            actionsCompleted: { [PostOnboardingActionId.recover]: true },
          },
        };
      },
    },
  );
}

const rowButton = (rowTestID: string, label: string) =>
  within(screen.getByTestId(rowTestID)).getByText(label);

describe("Settings Debug post-onboarding tool", () => {
  it("opens from Features and flows with its title", async () => {
    const { user } = render(<SettingsNavigator />, {
      overrideInitialState: withFlagOverrides({ newSettings: { enabled: true } }),
    });

    await user.press(await screen.findByTestId("settings-home-debug"));
    await user.press(await screen.findByTestId("settings-debug-section-featuresAndFlows"));
    await user.press(await screen.findByTestId("settings-debug-entry-postOnboarding"));

    expect(await screen.findByTestId("settings-debug-post-onboarding")).toBeVisible();
    expect(screen.getAllByText("Post-onboarding").length).toBeGreaterThan(0);
  });

  it("sets onboardingDate to today, then resets it to null", async () => {
    const { user, store } = renderTool();

    await user.press(rowButton("settings-debug-post-onboarding-date-set", "Set"));

    const onboardingDate = onboardingDateSelector(store.getState());
    expect(onboardingDate).not.toBeNull();
    expect(screen.getByText(`Current: ${onboardingDate?.toISOString()}`)).toBeVisible();

    await user.press(rowButton("settings-debug-post-onboarding-date-reset", "Reset"));

    expect(onboardingDateSelector(store.getState())).toBeNull();
    expect(screen.getByText("Current: null")).toBeVisible();
  });

  it("applies a complete Recover subscription and puts the Recover action back to do", async () => {
    const { user, store } = renderTool();

    await user.press(rowButton("settings-debug-post-onboarding-recover-complete", "Apply"));

    await waitFor(() =>
      expect(store.getState().recoverState.protectIdState[PROTECT_ID]).toEqual({
        subscriptionState: LedgerRecoverSubscriptionStateEnum.BACKUP_DONE,
        displayBanner: true,
      }),
    );
    expect(store.getState().postOnboarding.actionsCompleted[PostOnboardingActionId.recover]).toBe(
      false,
    );
  });

  it("starts the mock Stax post onboarding and leaves for the hub", async () => {
    const { user, store } = renderTool();

    await user.press(rowButton("settings-debug-post-onboarding-start-stax-mock", "Start"));

    const { deviceModelId, actionsToComplete } = store.getState().postOnboarding;
    expect(deviceModelId).toBe(DeviceModelId.stax);
    expect(actionsToComplete.length).toBeGreaterThan(0);
    expect(await screen.findByText("Base navigator")).toBeVisible();
  });
});
