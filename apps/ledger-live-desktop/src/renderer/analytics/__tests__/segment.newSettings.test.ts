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
        shareAnalytics: true,
        sharePersonalizedRecommandations: false,
      },
    } as State,
    fetchRemoteFlags: null,
  });

const stubNewSettingsFlag = (enabled: boolean) =>
  setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T) =>
    key === "newSettings" ? ({ enabled } as never) : null,
  );

describe("segment newSettings property", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setAnalyticsFeatureFlagMethod(null);
  });

  it.each([true, false])("sets newSettings %s as a user property", async enabled => {
    stubNewSettingsFlag(enabled);

    await startAnalytics(createStoreWithAnalytics());

    expect(mockIdentify.mock.calls.at(-1)![1]).toEqual(
      expect.objectContaining({ newSettings: enabled }),
    );
  });

  it("sends newSettings on a mandatory event", async () => {
    stubNewSettingsFlag(true);
    await startAnalytics(createStoreWithAnalytics());

    await track("toggle_clicked", {}, { mandatory: true });

    expect(mockTrack).toHaveBeenCalledWith(
      "toggle_clicked",
      expect.objectContaining({ newSettings: true }),
      expect.anything(),
    );
  });
});
