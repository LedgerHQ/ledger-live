jest.unmock("../segment");
jest.unmock("~/renderer/analytics/segment");
jest.unmock("src/renderer/analytics/segment");

const mockIdentify = jest.fn();

jest.mock("@segment/analytics-next", () => ({
  AnalyticsBrowser: {
    load: jest.fn(() => ({
      identify: mockIdentify,
      track: jest.fn(),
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

const stubDeviceOnboardingFlag = (flag: { enabled: boolean; params?: unknown } | null) =>
  setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T) =>
    key === "deviceOnboarding" ? (flag as never) : null,
  );

const lastIdentifyTraits = () => mockIdentify.mock.calls.at(-1)![1];

describe("segment deviceOnboarding traits", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setAnalyticsFeatureFlagMethod(null);
  });

  it("should report the OS update rollout independently of the onboarding flag", async () => {
    setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T) =>
      key === "deviceOnboardingOsUpdate" ? ({ enabled: true } as never) : null,
    );

    await startAnalytics(createStoreWithAnalytics());

    expect(lastIdentifyTraits().deviceOnboardingOsUpdate).toBe(true);
  });

  it("sends the flag and each param when the flag is enabled", async () => {
    stubDeviceOnboardingFlag({
      enabled: true,
      params: {
        offerLedgerSync: true,
        connectSeededDevice: true,
        connectUnseededDevice: false,
        unifiedEntryPoints: false,
        recover: true,
      },
    });

    await startAnalytics(createStoreWithAnalytics());

    expect(lastIdentifyTraits()).toEqual(
      expect.objectContaining({
        deviceOnboarding: {
          enabled: true,
          offerLedgerSync: true,
          connectSeededDevice: true,
          connectUnseededDevice: false,
          unifiedEntryPoints: false,
          recover: true,
        },
      }),
    );
  });

  it("sends the flag and every param as false when the flag is not loaded", async () => {
    stubDeviceOnboardingFlag(null);

    await startAnalytics(createStoreWithAnalytics());

    expect(lastIdentifyTraits()).toEqual(
      expect.objectContaining({
        deviceOnboardingOsUpdate: false,
        deviceOnboarding: {
          enabled: false,
          offerLedgerSync: false,
          connectSeededDevice: false,
          connectUnseededDevice: false,
          unifiedEntryPoints: false,
          recover: false,
        },
      }),
    );
  });
});

describe("segment recoverDetailedDrawerOnboarding user property", () => {
  const stubRecoverDetailedDrawerFlag = (flag: { enabled: boolean } | null) =>
    setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T) =>
      key === "recoverDetailedDrawerOnboarding" ? (flag as never) : null,
    );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setAnalyticsFeatureFlagMethod(null);
  });

  it("sends true when the flag is on", async () => {
    stubRecoverDetailedDrawerFlag({ enabled: true });

    await startAnalytics(createStoreWithAnalytics());

    expect(lastIdentifyTraits()).toEqual(
      expect.objectContaining({ recoverDetailedDrawerOnboarding: true }),
    );
  });

  it.each([
    ["off", { enabled: false }],
    ["not loaded", null],
  ])("sends false when the flag is %s", async (_state, flag) => {
    stubRecoverDetailedDrawerFlag(flag);

    await startAnalytics(createStoreWithAnalytics());

    expect(lastIdentifyTraits()).toEqual(
      expect.objectContaining({ recoverDetailedDrawerOnboarding: false }),
    );
  });
});
