import React, { useEffect, useReducer, useState } from "react";
import { act, fireEvent, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import {
  NotificationsPromptProvider,
  NotificationsPromptWrapper,
  setPushNotificationsDataOfUserInStorage,
  useNotificationsPrompt,
  type NotificationsPromptAfterActionSource,
} from "LLM/features/NotificationsPrompt";

import { i18n } from "~/context/Locale";
import storage from "LLM/storage";
import { notificationsDataOfUserSelector } from "~/reducers/notifications";
import { notificationsSelector } from "~/reducers/settings";
import { add, sub, type Duration } from "date-fns";
import { Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { NotificationsSettings } from "~/reducers/types";
import Braze from "@braze/react-native-sdk";
import { createNotificationsPromptFeatureFlags } from "../testUtils";

// Mock QueuedDrawer to bypass animation issues with Reanimated 4 in tests
jest.mock("LLM/components/QueuedDrawer", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require("react");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View, Pressable } = require("react-native");
  return {
    __esModule: true,
    default: (props: Record<string, unknown>) => {
      if (!props.isRequestingToBeOpened) return React.createElement(View, null);
      return React.createElement(
        View,
        null,
        React.createElement(Pressable, {
          testID: "drawer-backdrop",
          onPress: props.onBackdropPress,
        }),
        props.children,
      );
    },
  };
});

const AuthorizationStatus = {
  NOT_DETERMINED: -1,
  DENIED: 0,
  AUTHORIZED: 1,
  PROVISIONAL: 2,
  EPHEMERAL: 3,
} as const;

type AuthorizationStatusType = (typeof AuthorizationStatus)[keyof typeof AuthorizationStatus];

const mockRequestPermission = jest.fn<Promise<AuthorizationStatusType>, []>(() =>
  Promise.resolve(AuthorizationStatus.AUTHORIZED),
);
const mockHasPermission = jest.fn<Promise<AuthorizationStatusType>, []>(() =>
  Promise.resolve(AuthorizationStatus.AUTHORIZED),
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

const REPROMPT_SCHEDULE = [{ days: 7 }, { days: 30 }, { days: 90 }] as const;
const INACTIVITY_REPROMPT = { months: 6 } as const;

describe("NotificationsPrompt Integration", () => {
  const expectAppNotificationsSyncedWithBraze = () => {
    expect(jest.mocked(Braze.setCustomUserAttribute)).toHaveBeenCalledWith(
      "notificationsAllowed",
      true,
    );
    expect(jest.mocked(Braze.setCustomUserAttribute)).toHaveBeenCalledWith(
      "optInAnnouncements",
      true,
    );
    expect(jest.mocked(Braze.setCustomUserAttribute)).toHaveBeenCalledWith(
      "optInLargeMovers",
      true,
    );
  };

  async function setup({
    actionSource = "onboarding",
    osPermission,
    appNotifications,
    lastActionAt,
    dismissedOptInDrawerAtList,
    notificationSettings = {},
    skipStorageSetup = false,
  }: {
    actionSource?: NotificationsPromptAfterActionSource;
    osPermission: AuthorizationStatusType;
    appNotifications: boolean;
    lastActionAt?: number;
    dismissedOptInDrawerAtList?: number[];
    notificationSettings?: Partial<NotificationsSettings>;
    skipStorageSetup?: boolean;
  }) {
    mockHasPermission.mockResolvedValue(osPermission);
    mockRequestPermission.mockResolvedValue(osPermission);
    if (!skipStorageSetup) {
      await setPushNotificationsDataOfUserInStorage({
        lastActionAt,
        dismissedOptInDrawerAtList,
      });
    }

    function SetupComponent() {
      const [isReady, setIsReady] = useState(false);
      const [reloadCount, reload] = useReducer(x => x + 1, 0);

      const {
        notifyFlowCompleted,
        initPushNotificationsData,
        tryTriggerPushNotificationDrawerAfterInactivity,
      } = useNotificationsPrompt();

      useEffect(() => {
        initPushNotificationsData()
          .then(tryTriggerPushNotificationDrawerAfterInactivity)
          .then(() => setIsReady(true));

        // No dependency because we only want to run it once.
        // oxlint-disable-next-line react-hooks/exhaustive-deps
      }, [reloadCount]);

      if (!isReady) {
        return <Text>Loading permission status and push notifications data of user</Text>;
      }

      return (
        <>
          <Button onPress={() => notifyFlowCompleted(actionSource)}>Trigger drawer</Button>
          <Button onPress={reload}>Reload app</Button>
        </>
      );
    }

    const rendered = render(
      <NotificationsPromptProvider>
        <SetupComponent />
        <NotificationsPromptWrapper />
      </NotificationsPromptProvider>,
      {
        overrideInitialState: withFlagOverrides(
          createNotificationsPromptFeatureFlags({
            repromptSchedule: REPROMPT_SCHEDULE.map(s => ({
              months: 0,
              hours: 0,
              minutes: 0,
              seconds: 0,
              days: "days" in s ? s.days : 0,
            })),
            notificationsCategories: [
              {
                displayed: true,
                category: "announcementsCategory",
              },
              {
                displayed: true,
                category: "recommendationsCategory",
              },
              {
                displayed: true,
                category: "largeMoverCategory",
              },
              {
                displayed: true,
                category: "transactionsAlertsCategory",
              },
              {
                displayed: true,
                category: "totalMarketCap",
              },
              {
                displayed: true,
                category: "topGainersLosers",
              },
            ],
            inactivityEnabled: true,
          }),
          state => ({
            ...state,
            notifications: {
              ...state.notifications,
              permissionStatus: osPermission,
            },
            settingsNotifications: {
              ...state.settingsNotifications,
              ...notificationSettings,
              areNotificationsAllowed: appNotifications,
            },
            settings: {
              ...state.settings,
              hasCompletedOnboarding: true,
            },
          }),
        ),
      },
    );

    const notifyFlowCompleted = async () => {
      const triggerDrawerButton = await screen.findByRole("button", { name: /trigger drawer/i });
      fireEvent.press(triggerDrawerButton);
      act(() => {
        jest.runOnlyPendingTimers();
      });
    };

    await waitFor(() => {
      expect(
        screen.queryByText(/Loading permission status and push notifications data of user/i),
      ).not.toBeOnTheScreen();
    });

    return {
      ...rendered,
      notifyFlowCompleted,
    };
  }

  beforeEach(async () => {
    jest.setSystemTime(new Date("2025-01-01T00:00:00.000Z"));

    mockRequestPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);
    mockHasPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);

    await storage.deleteAll();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const advanceTime = (duration: Duration) => {
    const now = Date.now();
    const newTime = add(now, duration);
    jest.setSystemTime(newTime);
    act(() => jest.advanceTimersByTime(newTime.getTime() - now));
  };

  describe("legacy stored user data migration", () => {
    it("should backfill globalPushNotifications dismissals when loading legacy storage on init", async () => {
      const legacyDismissals = [sub(new Date(), { days: 1 }).getTime()];
      const lastActionAt = Date.now();

      await storage.save("pushNotificationsDataOfUser", {
        dismissedOptInDrawerAtList: legacyDismissals,
        lastActionAt,
      });

      const { store } = await setup({
        skipStorageSetup: true,
        osPermission: AuthorizationStatus.DENIED,
        appNotifications: false,
      });

      const expectedUserData = {
        dismissedOptInDrawerAtList: legacyDismissals,
        dismissedPromptAtListByTarget: { globalPushNotifications: legacyDismissals },
        lastActionAt,
      };

      await expect(storage.get("pushNotificationsDataOfUser")).resolves.toEqual(expectedUserData);
      expect(notificationsDataOfUserSelector(store.getState())).toEqual(expectedUserData);
    });

    it("should keep reprompt behavior for legacy users after dismissals are backfilled", async () => {
      const legacyDismissals = [sub(new Date(), { days: 8 }).getTime()];
      const lastActionAt = Date.now();

      await storage.save("pushNotificationsDataOfUser", {
        dismissedOptInDrawerAtList: legacyDismissals,
        lastActionAt,
      });

      const { notifyFlowCompleted } = await setup({
        skipStorageSetup: true,
        osPermission: AuthorizationStatus.DENIED,
        appNotifications: false,
      });

      await notifyFlowCompleted();
      expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
    });
  });

  describe("after an action", () => {
    describe("first time prompt", () => {
      describe("os not determined", () => {
        it("app notifications = false, should prompt immediately", async () => {
          const { notifyFlowCompleted } = await setup({
            osPermission: AuthorizationStatus.NOT_DETERMINED,
            appNotifications: false,
          });

          await notifyFlowCompleted();
          expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
        });

        it("app notifications = true, should prompt immediately", async () => {
          const { notifyFlowCompleted } = await setup({
            osPermission: AuthorizationStatus.NOT_DETERMINED,
            appNotifications: true,
          });

          await notifyFlowCompleted();
          expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
        });
      });

      describe("os denied", () => {
        it("app notifications = false, should not prompt immediately, then prompt after delay", async () => {
          const { notifyFlowCompleted } = await setup({
            osPermission: AuthorizationStatus.DENIED,
            appNotifications: false,
          });

          await notifyFlowCompleted();
          expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

          advanceTime(REPROMPT_SCHEDULE[0]);

          await notifyFlowCompleted();
          expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
        });

        it("app notifications = true, should not prompt immediately, then prompt after delay", async () => {
          const { notifyFlowCompleted } = await setup({
            osPermission: AuthorizationStatus.DENIED,
            appNotifications: true,
          });

          await notifyFlowCompleted();
          expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

          advanceTime(REPROMPT_SCHEDULE[0]);

          await notifyFlowCompleted();
          expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
        });
      });

      describe("os authorized", () => {
        it("app notifications = true, should never prompt", async () => {
          const { notifyFlowCompleted } = await setup({
            osPermission: AuthorizationStatus.AUTHORIZED,
            appNotifications: true,
          });

          await notifyFlowCompleted();
          expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

          advanceTime(REPROMPT_SCHEDULE[0]);

          await notifyFlowCompleted();
          expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

          advanceTime(REPROMPT_SCHEDULE[1]);
          await notifyFlowCompleted();
          expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
        });

        it.skip("app notifications = false, should not prompt immediately", () => {
          // this can only be tested E2E since the user will have to go to the settings to disable app notifications
          // when the user opts out of app notifications, he will be marked as opted out and will be prompted later based on reprompt_schedule
        });
      });
    });

    describe("multiple reprompts", () => {
      it("should never reprompt ever again when user finally opts in notifications", async () => {
        const { notifyFlowCompleted, user } = await setup({
          osPermission: AuthorizationStatus.NOT_DETERMINED,
          appNotifications: true,
        });

        await notifyFlowCompleted();
        const allowNotificationsButton = screen.getByText(i18n.t("notifications.prompt.allow"));
        expect(allowNotificationsButton).toBeOnTheScreen();

        mockRequestPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);
        mockHasPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);
        await user.press(allowNotificationsButton);
        await waitFor(() => expect(allowNotificationsButton).not.toBeOnTheScreen());

        advanceTime({
          years: 999,
        });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

        advanceTime({
          years: 999,
        });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
      });

      it("should enable app notifications directly when OS permission is already allowed", async () => {
        const { store, notifyFlowCompleted, user } = await setup({
          actionSource: "add_favorite_coin",
          osPermission: AuthorizationStatus.AUTHORIZED,
          appNotifications: false,
          notificationSettings: {
            announcementsCategory: false,
            largeMoverCategory: false,
          },
        });

        await notifyFlowCompleted();
        const allowNotificationsButton = screen.getByText(i18n.t("notifications.prompt.allow"));
        expect(allowNotificationsButton).toBeOnTheScreen();

        await user.press(allowNotificationsButton);
        await waitFor(() => expect(allowNotificationsButton).not.toBeOnTheScreen());

        expect(mockRequestPermission).not.toHaveBeenCalled();
        expect(notificationsSelector(store.getState())).toEqual(
          expect.objectContaining({
            areNotificationsAllowed: true,
            announcementsCategory: true,
            largeMoverCategory: true,
          }),
        );
        expectAppNotificationsSyncedWithBraze();

        advanceTime({
          years: 999,
        });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
      });

      it.each([
        ["denied", AuthorizationStatus.DENIED],
        ["not determined", AuthorizationStatus.NOT_DETERMINED],
      ])(
        "should enable app notifications when they are off and OS permission is %s",
        async (_, osPermission) => {
          const { store, notifyFlowCompleted, user } = await setup({
            osPermission,
            appNotifications: false,
            notificationSettings: {
              announcementsCategory: false,
              largeMoverCategory: false,
            },
          });

          expect(notificationsSelector(store.getState())).toEqual(
            expect.objectContaining({
              areNotificationsAllowed: false,
              announcementsCategory: false,
              largeMoverCategory: false,
            }),
          );

          if (osPermission === AuthorizationStatus.DENIED) {
            advanceTime(REPROMPT_SCHEDULE[0]);
          }

          await notifyFlowCompleted();
          const allowNotificationsButton = screen.getByText(i18n.t("notifications.prompt.allow"));
          expect(allowNotificationsButton).toBeOnTheScreen();

          await user.press(allowNotificationsButton);

          await waitFor(() =>
            expect(notificationsSelector(store.getState())).toEqual(
              expect.objectContaining({
                areNotificationsAllowed: true,
                announcementsCategory: true,
                largeMoverCategory: true,
              }),
            ),
          );
          expectAppNotificationsSyncedWithBraze();
        },
      );

      it("should reprompt after each delay when user opts out notifications by clicking on maybe later text", async () => {
        const { notifyFlowCompleted, user } = await setup({
          osPermission: AuthorizationStatus.AUTHORIZED,
          appNotifications: false,
        });

        await notifyFlowCompleted();
        const maybeLaterButton = screen.getByText(i18n.t("notifications.prompt.later"));
        expect(maybeLaterButton).toBeOnTheScreen();

        mockRequestPermission.mockResolvedValue(AuthorizationStatus.DENIED);
        mockHasPermission.mockResolvedValue(AuthorizationStatus.DENIED);
        await user.press(maybeLaterButton);
        await waitFor(() => expect(maybeLaterButton).not.toBeOnTheScreen());

        advanceTime(REPROMPT_SCHEDULE[0]);
        await notifyFlowCompleted();
        const maybeLaterButton1 = screen.getByText(i18n.t("notifications.prompt.later"));
        expect(maybeLaterButton1).toBeOnTheScreen();
        await user.press(maybeLaterButton1);
        await waitFor(() => expect(maybeLaterButton1).not.toBeOnTheScreen());

        advanceTime(REPROMPT_SCHEDULE[1]);
        await notifyFlowCompleted();
        const maybeLaterButton2 = screen.getByText(i18n.t("notifications.prompt.later"));
        expect(maybeLaterButton2).toBeOnTheScreen();
        await user.press(screen.getByText(i18n.t("notifications.prompt.later")));
        await waitFor(() => expect(maybeLaterButton2).not.toBeOnTheScreen());

        advanceTime(REPROMPT_SCHEDULE[2]);
        await notifyFlowCompleted();
        const maybeLaterButton3 = screen.getByText(i18n.t("notifications.prompt.later"));
        expect(maybeLaterButton3).toBeOnTheScreen();
        await user.press(maybeLaterButton3);
        await waitFor(() => expect(maybeLaterButton3).not.toBeOnTheScreen());

        // It should reprompt using the maximum delay, since we've already dismissed the drawer as many times as the length of reprompt_schedule allows.
        advanceTime(REPROMPT_SCHEDULE[0]);
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.later"))).not.toBeOnTheScreen();
        advanceTime(REPROMPT_SCHEDULE[2]);
        await notifyFlowCompleted();
        expect(screen.getByText(i18n.t("notifications.prompt.later"))).toBeOnTheScreen();
      });

      it("should reprompt after each delay when user opts out notifications by clicking on backdrop", async () => {
        const { notifyFlowCompleted, user } = await setup({
          osPermission: AuthorizationStatus.AUTHORIZED,
          appNotifications: false,
        });

        await notifyFlowCompleted();
        const backdrop = screen.getByTestId("drawer-backdrop");
        await user.press(backdrop);
        await waitFor(() => expect(backdrop).not.toBeOnTheScreen());

        advanceTime(REPROMPT_SCHEDULE[0]);
        await notifyFlowCompleted();
        const backdrop1 = screen.getByTestId("drawer-backdrop");
        expect(backdrop1).toBeOnTheScreen();
        await user.press(backdrop1);
        await waitFor(() => expect(backdrop1).not.toBeOnTheScreen());

        advanceTime(REPROMPT_SCHEDULE[1]);
        await notifyFlowCompleted();
        const backdrop2 = screen.getByTestId("drawer-backdrop");
        expect(backdrop2).toBeOnTheScreen();
        await user.press(backdrop2);
        await waitFor(() => expect(backdrop2).not.toBeOnTheScreen());

        advanceTime(REPROMPT_SCHEDULE[2]);
        await notifyFlowCompleted();
        const backdrop3 = screen.getByTestId("drawer-backdrop");
        expect(backdrop3).toBeOnTheScreen();
        await user.press(backdrop3);
        await waitFor(() => expect(backdrop3).not.toBeOnTheScreen());
      });

      it("should not reprompt when delay is not reached", async () => {
        const { notifyFlowCompleted, user } = await setup({
          osPermission: AuthorizationStatus.AUTHORIZED,
          appNotifications: false,
        });

        await notifyFlowCompleted();
        const maybeLaterButton = screen.getByText(i18n.t("notifications.prompt.later"));
        await user.press(maybeLaterButton);
        await waitFor(() => expect(maybeLaterButton).not.toBeOnTheScreen());

        advanceTime({ days: REPROMPT_SCHEDULE[0].days / 99 });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.later"))).not.toBeOnTheScreen();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

        advanceTime({ days: REPROMPT_SCHEDULE[0].days / 99 });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.later"))).not.toBeOnTheScreen();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

        advanceTime(REPROMPT_SCHEDULE[0]);
        await notifyFlowCompleted();
        await waitFor(() =>
          expect(screen.getByText(i18n.t("notifications.prompt.later"))).toBeOnTheScreen(),
        );
        expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
        await user.press(screen.getByTestId("drawer-backdrop"));
        await waitFor(() => expect(screen.queryByTestId("drawer-backdrop")).not.toBeOnTheScreen());

        advanceTime({ days: REPROMPT_SCHEDULE[1].days / 99 });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.later"))).not.toBeOnTheScreen();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

        advanceTime({ days: REPROMPT_SCHEDULE[1].days / 99 });
        await notifyFlowCompleted();
        expect(screen.queryByText(i18n.t("notifications.prompt.later"))).not.toBeOnTheScreen();
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

        advanceTime(REPROMPT_SCHEDULE[1]);
        await notifyFlowCompleted();
        await waitFor(() =>
          expect(screen.getByText(i18n.t("notifications.prompt.later"))).toBeOnTheScreen(),
        );
        expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
      });
    });
  });

  describe("after inactivity", () => {
    it("should prompt after inactivity", async () => {
      await setup({
        osPermission: AuthorizationStatus.AUTHORIZED,
        appNotifications: false,
        lastActionAt: sub(Date.now(), INACTIVITY_REPROMPT).getTime(),
      });

      act(() => jest.runOnlyPendingTimers());
      expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
    });

    it("should not prompt drawer if user is not inactive enough", async () => {
      await setup({
        osPermission: AuthorizationStatus.AUTHORIZED,
        appNotifications: false,
        lastActionAt: sub(Date.now(), { months: INACTIVITY_REPROMPT.months / 2 }).getTime(),
      });

      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
    });

    it("should not prompt if user is already opted in", async () => {
      await setup({
        osPermission: AuthorizationStatus.AUTHORIZED,
        appNotifications: true,
        lastActionAt: sub(Date.now(), INACTIVITY_REPROMPT).getTime(),
      });

      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
    });

    it("should only prompt drawer when the user becomes inactive", async () => {
      const { user } = await setup({
        osPermission: AuthorizationStatus.AUTHORIZED,
        appNotifications: false,
        lastActionAt: Date.now(),
      });

      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

      advanceTime(INACTIVITY_REPROMPT);
      await user.press(screen.getByText(/reload app/i));
      act(() => jest.runOnlyPendingTimers());
      await waitFor(() => {
        expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
      });
    });

    it("should stop prompting drawer after user opts in notifications", async () => {
      const { user } = await setup({
        osPermission: AuthorizationStatus.NOT_DETERMINED,
        appNotifications: true,
        lastActionAt: sub(Date.now(), INACTIVITY_REPROMPT).getTime(),
      });
      mockRequestPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);
      mockHasPermission.mockResolvedValue(AuthorizationStatus.AUTHORIZED);

      act(() => jest.runOnlyPendingTimers());
      const allowNotificationsButton = await screen.findByText(
        i18n.t("notifications.prompt.allow"),
      );
      expect(allowNotificationsButton).toBeOnTheScreen();

      await user.press(allowNotificationsButton);
      await waitFor(() => expect(allowNotificationsButton).not.toBeOnTheScreen());

      advanceTime(INACTIVITY_REPROMPT);
      await user.press(screen.getByText(/reload app/i));
      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

      advanceTime({ months: INACTIVITY_REPROMPT.months * 999 });
      await user.press(screen.getByText(/reload app/i));
      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
    });

    it("should stop prompting drawer after user is redirected to settings and opts in notifications", async () => {
      const firstAppRender = await setup({
        osPermission: AuthorizationStatus.DENIED,
        appNotifications: true,
        lastActionAt: sub(Date.now(), INACTIVITY_REPROMPT).getTime(),
      });

      act(() => jest.runOnlyPendingTimers());
      const allowNotificationsButton = await screen.findByText(
        i18n.t("notifications.prompt.allow"),
      );
      expect(allowNotificationsButton).toBeOnTheScreen();
      await firstAppRender.user.press(allowNotificationsButton);
      await waitFor(() => expect(allowNotificationsButton).not.toBeOnTheScreen());

      // Simulate the app being closed and reopened after the user opts in notifications
      await firstAppRender.unmountAsync();
      const secondAppRender = await setup({
        osPermission: AuthorizationStatus.AUTHORIZED,
        appNotifications: true,
      });

      advanceTime(INACTIVITY_REPROMPT);
      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

      advanceTime({ months: INACTIVITY_REPROMPT.months * 999 });
      await secondAppRender.user.press(screen.getByText(/reload app/i));
      act(() => jest.runOnlyPendingTimers());
      expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();
    });

    describe("with action reprompt logic", () => {
      it("should not affect the action reprompt logic when user dismisses the opt in drawer from inactivity", async () => {
        const { notifyFlowCompleted, user } = await setup({
          osPermission: AuthorizationStatus.AUTHORIZED,
          appNotifications: false,
          lastActionAt: sub(Date.now(), INACTIVITY_REPROMPT).getTime(),
        });

        act(() => jest.runOnlyPendingTimers());
        const maybeLaterButton = screen.getByText(i18n.t("notifications.prompt.later"));
        await user.press(maybeLaterButton);
        expect(maybeLaterButton).not.toBeOnTheScreen();

        advanceTime(INACTIVITY_REPROMPT);
        await user.press(screen.getByText(/reload app/i));
        act(() => jest.runOnlyPendingTimers());
        const backdrop = await screen.getByTestId("drawer-backdrop");
        await user.press(backdrop);
        expect(backdrop).not.toBeOnTheScreen();

        // User has never seen the opt in drawer after an action, so we should prompt it.
        await notifyFlowCompleted();
        expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
        await user.press(screen.getByText(i18n.t("notifications.prompt.later")));

        // We have dismissed the opt in drawer from inactivity 2 times.
        // And once from an action.
        // So the first reprompt delay for an action should be applied (7 days).
        advanceTime(REPROMPT_SCHEDULE[0]);
        await notifyFlowCompleted();
        expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
      });

      it("should restart inactivity timer when the user opts out of notifications after an action", async () => {
        const { notifyFlowCompleted, user } = await setup({
          osPermission: AuthorizationStatus.AUTHORIZED,
          appNotifications: false,
          lastActionAt: sub(Date.now(), { months: INACTIVITY_REPROMPT.months / 2 }).getTime(), // 3 months ago
        });

        // User is not inactive enough yet (only 3 months, needs 6)
        act(() => jest.runOnlyPendingTimers());
        expect(screen.queryByText(i18n.t("notifications.prompt.later"))).not.toBeOnTheScreen();

        // User triggers drawer after an action and opts out
        // This updates lastActionAt to NOW, restarting the inactivity timer
        await notifyFlowCompleted();
        const maybeLaterButton = screen.getByText(i18n.t("notifications.prompt.later"));
        expect(maybeLaterButton).toBeOnTheScreen();
        await user.press(maybeLaterButton);
        expect(maybeLaterButton).not.toBeOnTheScreen();

        // Advance 3 more months (total 6 from original, but only 3 from opt-out)
        // User should NOT be inactive yet (needs 6 months from opt-out time)
        advanceTime({ months: INACTIVITY_REPROMPT.months / 2 });
        await user.press(screen.getByText(/reload app/i));
        act(() => jest.runOnlyPendingTimers());
        expect(screen.queryByText(i18n.t("notifications.prompt.allow"))).not.toBeOnTheScreen();

        // Advance another 3 months (6 months from opt-out time)
        // User should NOW be inactive and see the prompt
        advanceTime({ months: INACTIVITY_REPROMPT.months / 2 });
        await user.press(screen.getByText(/reload app/i));
        act(() => jest.runOnlyPendingTimers());
        expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
      });
    });
  });

  describe("protected onboarding flow", () => {
    it("should skip permissions sync and show notifications drawer after an action", async () => {
      const { notifyFlowCompleted } = await setup({
        skipStorageSetup: true,
        osPermission: AuthorizationStatus.NOT_DETERMINED,
        appNotifications: true,
        actionSource: "onboarding",
      });

      await notifyFlowCompleted();

      expect(screen.getByText(i18n.t("notifications.prompt.allow"))).toBeOnTheScreen();
    });
  });
});
