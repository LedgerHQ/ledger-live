import { track } from "@shared/analytics";
import React from "react";
import { View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  renderWithReactQuery,
  screen,
  waitFor,
  withFlagOverrides,
  act,
} from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import storage from "LLM/storage";
import ReceiveFundsNavigator from "~/components/RootNavigator/ReceiveFundsNavigator";
import { NavigatorName, ScreenName } from "~/const";
import { BTC_ACCOUNT } from "@ledgerhq/live-common/modularDrawer/__mocks__/accounts.mock";
import GlobalDrawers from "~/GlobalDrawers";
import { AuthorizationStatus } from "@react-native-firebase/messaging";
import {
  createNotificationsPromptFeatureFlags,
  transactionsAlertsDrawerPromptCategoryConfig,
} from "../testUtils";

type AuthorizationStatusType = (typeof AuthorizationStatus)[keyof typeof AuthorizationStatus];

const mockRequestPermission = jest.fn<Promise<AuthorizationStatusType>, []>(() =>
  Promise.resolve(AuthorizationStatus.NOT_DETERMINED),
);
const mockHasPermission = jest.fn<Promise<AuthorizationStatusType>, []>(() =>
  Promise.resolve(AuthorizationStatus.NOT_DETERMINED),
);

jest.mock("@react-native-firebase/messaging", () => {
  const AuthorizationStatus = {
    NOT_DETERMINED: -1,
    DENIED: 0,
    AUTHORIZED: 1,
    PROVISIONAL: 2,
    EPHEMERAL: 3,
  } as const;

  return {
    AuthorizationStatus,
    getMessaging: jest.fn(() => ({
      requestPermission: mockRequestPermission,
      hasPermission: mockHasPermission,
    })),
    requestPermission: () => mockRequestPermission(),
    hasPermission: () => mockHasPermission(),
  };
});

const featureFlagsForReceivePrompt = createNotificationsPromptFeatureFlags();
const featureFlagsForTransactionsAlertsReceivePrompt = createNotificationsPromptFeatureFlags({
  notificationsCategories: [transactionsAlertsDrawerPromptCategoryConfig],
});

describe("NotificationsPrompt receive flow", () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  beforeEach(async () => {
    jest.setSystemTime(new Date("2025-01-01T00:00:00.000Z"));
    mockRequestPermission.mockResolvedValue(AuthorizationStatus.NOT_DETERMINED);
    mockHasPermission.mockResolvedValue(AuthorizationStatus.NOT_DETERMINED);
    await storage.deleteAll();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const Stack = createNativeStackNavigator();

  const HOME_SCREEN = "Home";

  function HomeScreen() {
    return <View />;
  }

  const receiveFlowNavigationState = {
    index: 1,
    routes: [
      {
        name: HOME_SCREEN,
      },
      {
        name: NavigatorName.ReceiveFunds,
        state: {
          index: 0,
          routes: [
            {
              name: ScreenName.ReceiveConnectDevice,
              params: {
                accountId: BTC_ACCOUNT.id,
              },
            },
          ],
        },
      },
    ],
  };

  function ReceiveFlowTestApp() {
    return (
      <GlobalDrawers>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name={HOME_SCREEN} component={HomeScreen} />
          <Stack.Screen name={NavigatorName.ReceiveFunds} component={ReceiveFundsNavigator} />
        </Stack.Navigator>
      </GlobalDrawers>
    );
  }

  it("should prompt the notifications drawer when leaving the receive flow", async () => {
    const { user } = renderWithReactQuery(<ReceiveFlowTestApp />, {
      navigationInitialState: receiveFlowNavigationState,
      overrideInitialState: withFlagOverrides(featureFlagsForReceivePrompt, state => ({
        ...state,
        accounts: {
          ...state.accounts,
          active: [BTC_ACCOUNT],
        },
        notifications: {
          ...state.notifications,
          permissionStatus: AuthorizationStatus.NOT_DETERMINED,
        },
        settingsNotifications: {
          ...state.settingsNotifications,
          areNotificationsAllowed: true,
        },
        settings: {
          ...state.settings,
          readOnlyModeEnabled: true,
        },
      })),
    });

    await user.press(await screen.findByText(i18n.t("common.continue")));
    await waitFor(() => expect(screen.getByTestId("button-receive-confirmation")).toBeVisible());

    const backButtons = screen.getAllByTestId("navigation-header-back-button");
    await user.press(backButtons[backButtons.length - 1]);
    await act(async () => {
      await jest.runOnlyPendingTimersAsync();
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t("notifications.prompt.later"))).toBeVisible();
    });
    expect(track).toHaveBeenCalledWith("attempt_to_trigger_push_notification_drawer_after_action", {
      action: "receive",
      shouldPrompt: true,
      repromptDelay: null,
      dismissedCount: 0,
      skipReason: undefined,
      drawerPromptTarget: "globalPushNotifications",
    });
    const allowNotificationsButton = screen.getByText(i18n.t("notifications.prompt.allow"));
    expect(allowNotificationsButton).toBeVisible();
    await user.press(allowNotificationsButton);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "allow notifications",
      page: "Drawer push notification opt-in",
      source: "receive",
      drawerPromptTarget: "globalPushNotifications",
      repromptDelay: null,
      dismissedCount: 0,
    });
  });

  it("should prompt the transaction alerts drawer when a globally opted-in user leaves the receive flow", async () => {
    mockRequestPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);
    mockHasPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);

    const { user } = renderWithReactQuery(<ReceiveFlowTestApp />, {
      navigationInitialState: receiveFlowNavigationState,
      overrideInitialState: withFlagOverrides(
        featureFlagsForTransactionsAlertsReceivePrompt,
        state => ({
          ...state,
          accounts: {
            ...state.accounts,
            active: [BTC_ACCOUNT],
          },
          notifications: {
            ...state.notifications,
            permissionStatus: AuthorizationStatus.AUTHORIZED,
          },
          settingsNotifications: {
            ...state.settingsNotifications,
            areNotificationsAllowed: true,
            transactionsAlertsCategory: false,
          },
          settings: {
            ...state.settings,
            readOnlyModeEnabled: true,
          },
        }),
      ),
    });

    await user.press(await screen.findByText(i18n.t("common.continue")));
    await waitFor(() => expect(screen.getByTestId("button-receive-confirmation")).toBeVisible());

    const backButtons = screen.getAllByTestId("navigation-header-back-button");
    await user.press(backButtons[backButtons.length - 1]);
    await act(async () => {
      await jest.runOnlyPendingTimersAsync();
    });

    await waitFor(() => {
      expect(
        screen.getByText(i18n.t("notifications.prompt.transactionsAlerts.title")),
      ).toBeVisible();
    });
    expect(screen.getByText(i18n.t("notifications.prompt.transactionsAlerts.desc"))).toBeVisible();
    expect(screen.queryByText(i18n.t("notifications.prompt.title"))).not.toBeOnTheScreen();
    expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeVisible();
  });
});
