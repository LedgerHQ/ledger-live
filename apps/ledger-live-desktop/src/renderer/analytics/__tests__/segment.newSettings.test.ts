jest.unmock("../segment");
jest.unmock("~/renderer/analytics/segment");
jest.unmock("src/renderer/analytics/segment");
jest.unmock("@shared/analytics");

const mockIdentify = jest.fn();
const mockTrack = jest.fn();

jest.mock("@segment/analytics-next", () => ({
  AnalyticsBrowser: {
    load: jest.fn(() => ({
      identify: mockIdentify,
      track: mockTrack,
    })),
  },
}));

jest.mock("~/renderer/logger", () => ({
  __esModule: true,
  default: {
    analyticsPage: jest.fn(),
    analyticsStart: jest.fn(),
    analyticsTrack: jest.fn(),
    onReduxAction: jest.fn(),
  },
}));

import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { track } from "@shared/analytics";
import type { FeatureId } from "@shared/feature-flags";
import createStore from "~/state-manager/configureStore";
import type { State } from "~/renderer/reducers";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { setAnalyticsFeatureFlagMethod, startAnalytics } from "../segment";

const createStoreWithAnalytics = () =>
  createStore({
    state: {
      settings: {
        ...SETTINGS_INITIAL_STATE,
      },
      settingsPrivacy: {
        ...settingsPrivacyInitialState,
        analytics: true,
        personalizedRecommendations: false,
      },
    } as State,
    fetchRemoteFlags: null,
  });

const HIDE_BOTH_ROWS = { hideMyLedgerProvider: true, hideMockAppUpdate: true };
const BOTH_ROWS = ["myLedgerProvider", "mockAppUpdate"];

const stubNewSettingsFlag = (enabled: boolean) =>
  setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T) =>
    key === "newSettings" ? ({ enabled, params: HIDE_BOTH_ROWS } as never) : null,
  );

const NEW_SETTINGS_ON = { newSettings: { enabled: true, params: { hiddenSettings: BOTH_ROWS } } };

describe("segment newSettings property", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setAnalyticsFeatureFlagMethod(null);
  });

  it.each([
    { enabled: true, hiddenSettings: BOTH_ROWS },
    { enabled: false, hiddenSettings: [] },
  ])(
    "sets newSettings $enabled with its hidden settings as a user property",
    async ({ enabled, hiddenSettings }) => {
      stubNewSettingsFlag(enabled);

      await startAnalytics(createStoreWithAnalytics());

      expect(mockIdentify.mock.calls.at(-1)![1]).toEqual(
        expect.objectContaining({ newSettings: { enabled, params: { hiddenSettings } } }),
      );
    },
  );

  it("sends newSettings with its hidden settings on every event", async () => {
    stubNewSettingsFlag(true);
    await startAnalytics(createStoreWithAnalytics());

    await track("button_clicked", { button: "privacy policy" });

    expect(mockTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining(NEW_SETTINGS_ON),
      expect.anything(),
    );
  });

  it("sends newSettings on a mandatory event", async () => {
    stubNewSettingsFlag(true);
    await startAnalytics(createStoreWithAnalytics());

    await track("toggle_clicked", {}, { mandatory: true });

    expect(mockTrack).toHaveBeenCalledWith(
      "toggle_clicked",
      expect.objectContaining(NEW_SETTINGS_ON),
      expect.anything(),
    );
  });
});
