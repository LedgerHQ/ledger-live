import React from "react";
import { fireEvent, render, screen } from "@tests/test-renderer";
import { NotificationsPromptQaToolScreen } from "../NotificationsPromptQaToolScreen";
import { useNotificationsPromptQaToolViewModel } from "../useNotificationsPromptQaToolViewModel";
import { NOTIFICATIONS_QA_VERDICT_META } from "../utils";

jest.mock("../useNotificationsPromptQaToolViewModel", () => ({
  useNotificationsPromptQaToolViewModel: jest.fn(),
}));

jest.mock("@features/flow-settings/native", () => {
  const { View } = require("react-native");
  return {
    SettingsScrollView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock("~/components/QueuedDrawer", () => {
  const { View, Pressable } = require("react-native");
  return {
    __esModule: true,
    default: (props: {
      isRequestingToBeOpened?: boolean;
      onBackdropPress?: () => void;
      children?: React.ReactNode;
    }) => {
      if (!props.isRequestingToBeOpened) return <View />;
      return (
        <View>
          <Pressable testID="drawer-backdrop" onPress={props.onBackdropPress} />
          {props.children}
        </View>
      );
    },
  };
});

jest.mock("LLM/features/NotificationsPrompt/screens/NotificationsPromptDrawerView", () => ({
  NotificationsPromptDrawerView: ({ onAllow }: { onAllow: () => void }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable testID="qa-preview-allow" onPress={onAllow}>
        <Text>Preview allow</Text>
      </Pressable>
    );
  },
}));

const mockedViewModel = useNotificationsPromptQaToolViewModel as jest.Mock;

function renderScreen() {
  return render(<NotificationsPromptQaToolScreen />);
}

function buildViewModel(overrides: Record<string, unknown> = {}) {
  return {
    selectedSource: "onboarding",
    setSelectedSource: jest.fn(),
    isBaselineCaptured: true,
    verdict: "Show drawer",
    verdictMeta: NOTIFICATIONS_QA_VERDICT_META["Show drawer"],
    reason: "Eligible now",
    rawReason: "kind: show",
    resolvedPromptTarget: "globalPushNotifications",
    forceOpenDrawerLabel: "Force open globalPushNotifications drawer — bypass rules",
    decision: {
      kind: "show",
      source: "onboarding",
      delayMs: 0,
      drawerPromptTarget: "globalPushNotifications",
      dismissedCount: 0,
    },
    sourceLabel: "Onboarding",
    tab: "scenarios",
    setTab: jest.fn(),
    isPreviewOpen: false,
    previewTarget: "globalPushNotifications",
    closePreview: jest.fn(),
    onPreviewDrawer: jest.fn(),
    onApplyScenario: jest.fn(),
    onResetAll: jest.fn(),
    onTriggerProductionDrawer: jest.fn(),
    onForceOpenDrawer: jest.fn(),
    onMarkInactive: jest.fn(),
    onMarkRepromptable: jest.fn(),
    onKeepTwoDismissals: jest.fn(),
    userStateFields: [
      {
        label: "OS notification permission",
        value: "Not determined",
        raw: "permissionStatus: -1",
        status: { label: "Off", tone: "gray" },
      },
    ],
    decisionFields: [
      {
        label: "Drawer target",
        value: "globalPushNotifications",
        raw: "drawerPromptTarget: globalPushNotifications · dismissedCount: 0",
        status: { label: "Resolved", tone: "success" },
      },
    ],
    featureFields: [
      {
        label: "Braze notifications prompt",
        value: "Enabled",
        raw: "feature: brazePushNotifications",
        status: { label: "On", tone: "success" },
      },
    ],
    ...overrides,
  };
}

describe("NotificationsPromptQaToolScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedViewModel.mockReturnValue(buildViewModel());
  });

  it("should show the headline verdict and force-open the resolved target", () => {
    const onForceOpenDrawer = jest.fn();
    mockedViewModel.mockReturnValue(buildViewModel({ onForceOpenDrawer }));

    renderScreen();

    expect(screen.getByText("NOTIFICATIONS PROMPT — QA")).toBeVisible();
    expect(screen.getAllByText("Show drawer").length).toBeGreaterThan(0);
    expect(screen.getByText("Eligible now")).toBeVisible();
    expect(
      screen.getByText("Force open globalPushNotifications drawer — bypass rules"),
    ).toBeVisible();

    fireEvent.press(screen.getByText("Force open globalPushNotifications drawer — bypass rules"));
    expect(onForceOpenDrawer).toHaveBeenCalled();
  });

  it("should apply a named scenario", () => {
    const onApplyScenario = jest.fn();
    mockedViewModel.mockReturnValue(buildViewModel({ onApplyScenario }));

    renderScreen();

    fireEvent.press(screen.getByLabelText("Apply First prompt scenario"));
    expect(onApplyScenario).toHaveBeenCalledWith(expect.objectContaining({ id: "first-prompt" }));
  });

  it("should show inspector fields on the Inspect tab", () => {
    mockedViewModel.mockReturnValue(buildViewModel({ tab: "inspect" }));

    renderScreen();

    expect(screen.getByText("Current user and device state")).toBeVisible();
    expect(
      screen.getByText("drawerPromptTarget: globalPushNotifications · dismissedCount: 0"),
    ).toBeVisible();
    expect(screen.getByText("feature: brazePushNotifications")).toBeVisible();
  });

  it("should request the drawer preview and close it from the drawer", () => {
    const onPreviewDrawer = jest.fn();
    const closePreview = jest.fn();
    mockedViewModel.mockReturnValue(
      buildViewModel({ onPreviewDrawer, closePreview, isPreviewOpen: true }),
    );

    renderScreen();

    fireEvent.press(screen.getByText("Preview drawer"));
    expect(onPreviewDrawer).toHaveBeenCalled();

    fireEvent.press(screen.getByTestId("qa-preview-allow"));
    expect(closePreview).toHaveBeenCalled();
  });

  it("should reset all when a baseline was captured", () => {
    const onResetAll = jest.fn();
    mockedViewModel.mockReturnValue(buildViewModel({ onResetAll, isBaselineCaptured: true }));

    renderScreen();

    fireEvent.press(screen.getByText("Reset all"));
    expect(onResetAll).toHaveBeenCalled();
  });
});
