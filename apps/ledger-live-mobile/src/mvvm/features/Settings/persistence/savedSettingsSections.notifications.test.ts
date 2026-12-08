import settingsNotifications, {
  setNotifications,
  settingsNotificationsInitialState,
} from "@domain/entity-settings-notifications";
import type { State } from "~/reducers/types";
import { composeSavedSettings, splitSavedSettings } from "./savedSettingsSections";

const stateOf = (notifications = settingsNotificationsInitialState) =>
  ({
    settings: { theme: "dark" },
    settingsSecurity: { hideBalance: false, mevProtection: true, autoLockTimeout: 10 },
    settingsNotifications: notifications,
  }) as unknown as State;

const restore = (saved: Record<string, unknown>) =>
  splitSavedSettings(saved).sectionActions.reduce(
    settingsNotifications,
    settingsNotificationsInitialState,
  );

describe("notifications section of the saved settings", () => {
  it("saves the notifications next to the legacy settings under their legacy key", () => {
    const notifications = settingsNotifications(
      settingsNotificationsInitialState,
      setNotifications({ transactionsAlertsCategory: true, totalMarketCap: false }),
    );

    expect(composeSavedSettings(stateOf(notifications))).toMatchObject({
      theme: "dark",
      notifications: {
        ...settingsNotificationsInitialState,
        transactionsAlertsCategory: true,
        totalMarketCap: false,
      },
    });
  });

  it("keeps the saved values after an update", () => {
    const saved = {
      theme: "dark",
      notifications: { areNotificationsAllowed: false, largeMoverCategory: false },
    };

    expect(splitSavedSettings(saved).legacy).toEqual({ theme: "dark" });
    expect(restore(saved)).toEqual({
      ...settingsNotificationsInitialState,
      areNotificationsAllowed: false,
      largeMoverCategory: false,
    });
  });

  it("keeps the defaults for what is not saved", () => {
    expect(restore({ theme: "dark" })).toEqual(settingsNotificationsInitialState);
  });

  it("ignores a saved value of the wrong type", () => {
    expect(
      restore({ notifications: { announcementsCategory: "yes", topGainersLosers: false } }),
    ).toEqual({
      ...settingsNotificationsInitialState,
      topGainersLosers: false,
    });
  });
});
