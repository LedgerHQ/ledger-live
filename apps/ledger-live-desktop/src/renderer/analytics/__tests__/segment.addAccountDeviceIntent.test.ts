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

const stubFlags = (enabledFlags: readonly FeatureId[]) =>
  setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T) =>
    enabledFlags.includes(key) ? ({ enabled: true } as never) : null,
  );

describe("segment addAccountDeviceIntent property", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setAnalyticsFeatureFlagMethod(null);
  });

  it.each([
    {
      when: "the desktop flag is on",
      flags: ["addAccountDeviceIntent"] as const,
      expected: true,
    },
    { when: "no flag is on", flags: [] as const, expected: false },
  ])(
    "sets addAccountDeviceIntent $expected as a user property when $when",
    async ({ flags, expected }) => {
      stubFlags(flags);

      await startAnalytics(createStoreWithAnalytics());

      expect(mockIdentify.mock.calls.at(-1)![1]).toEqual(
        expect.objectContaining({ addAccountDeviceIntent: expected }),
      );
    },
  );

  it.each([true, false])("sends addAccountDeviceIntent %s on a mandatory event", async enabled => {
    stubFlags(enabled ? ["addAccountDeviceIntent"] : []);
    await startAnalytics(createStoreWithAnalytics());

    await track("toggle_clicked", {}, { mandatory: true });

    expect(mockTrack).toHaveBeenCalledWith(
      "toggle_clicked",
      expect.objectContaining({ addAccountDeviceIntent: enabled }),
      expect.anything(),
    );
  });

  it.each([true, false])("sends addAccountDeviceIntent %s on every event", async enabled => {
    stubFlags(enabled ? ["addAccountDeviceIntent"] : []);
    await startAnalytics(createStoreWithAnalytics());

    await track("button_clicked", { button: "privacy policy" });

    expect(mockTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ addAccountDeviceIntent: enabled }),
      expect.anything(),
    );
  });
});
