import {
  SETTINGS_NOTIFICATIONS_SAVED_KEY,
  settingsNotificationsFromSaved,
  settingsNotificationsToSaved,
} from "./saved";
import { mockSettingsNotifications } from "./schema.mock";

describe("saved notifications settings", () => {
  it("keeps the saved key of the legacy settings", () => {
    expect(SETTINGS_NOTIFICATIONS_SAVED_KEY).toBe("notifications");
  });

  it("saves all the values under the notifications key", () => {
    const state = mockSettingsNotifications({ transactionsAlertsCategory: true });

    expect(settingsNotificationsToSaved(state)).toEqual({ notifications: state });
  });

  it("restores what it saved", () => {
    const state = mockSettingsNotifications({
      areNotificationsAllowed: false,
      totalMarketCap: false,
    });

    expect(settingsNotificationsFromSaved(settingsNotificationsToSaved(state))).toEqual(state);
  });

  it("restores a partial saved object", () => {
    expect(
      settingsNotificationsFromSaved({ notifications: { largeMoverCategory: false } }),
    ).toEqual({
      largeMoverCategory: false,
    });
  });

  it("ignores unknown keys and values of the wrong type", () => {
    expect(
      settingsNotificationsFromSaved({
        notifications: {
          announcementsCategory: "yes",
          somethingNew: true,
          topGainersLosers: false,
        },
      }),
    ).toEqual({ topGainersLosers: false });
  });

  it.each([{}, { notifications: null }, { notifications: "on" }])(
    "restores nothing from %j",
    saved => {
      expect(settingsNotificationsFromSaved(saved)).toEqual({});
    },
  );
});
