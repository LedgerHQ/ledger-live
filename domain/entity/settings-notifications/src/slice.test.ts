import reducer, {
  selectNotifications,
  setNotifications,
  settingsNotificationsInitialState,
} from "./slice";
import { mockSettingsNotificationsSliceState } from "./slice.mock";

describe("settingsNotifications slice", () => {
  it("starts with the legacy defaults of the mobile app", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      areNotificationsAllowed: true,
      announcementsCategory: true,
      largeMoverCategory: true,
      transactionsAlertsCategory: false,
      totalMarketCap: true,
      topGainersLosers: true,
    });
  });

  it("merges a partial change and keeps the other values", () => {
    const state = reducer(undefined, setNotifications({ largeMoverCategory: false }));

    expect(state).toEqual({ ...settingsNotificationsInitialState, largeMoverCategory: false });
  });

  it("reads all the values through its selector", () => {
    const root = mockSettingsNotificationsSliceState({ topGainersLosers: false });

    expect(selectNotifications(root)).toEqual(root.settingsNotifications);
  });
});
