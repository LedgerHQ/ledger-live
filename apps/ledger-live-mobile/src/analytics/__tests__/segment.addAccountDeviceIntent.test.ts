import { track } from "@shared/analytics";
import { waitFor } from "@testing-library/react-native";
import { configureStore } from "@reduxjs/toolkit";
import type { FeatureId, Features } from "@shared/feature-flags";
import reducers from "~/reducers";
import type { AppStore } from "~/reducers";
import { setAnalytics, setAnalyticsConsentInfo } from "~/actions/settings";
import * as segment from "../segment";

jest.unmock("../segment");
jest.unmock("@shared/analytics");

const { _trackMock: mockTrack, _identifyMock: mockIdentify } =
  require("@segment/analytics-react-native") as {
    _trackMock: jest.Mock;
    _identifyMock: jest.Mock;
  };

const makeStore = (analyticsEnabled: boolean): AppStore => {
  const store = configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ serializableCheck: false, immutableCheck: false }),
  }) as AppStore;
  store.dispatch(
    setAnalyticsConsentInfo({ consentDate: "2026-04-29T00:00:00.000Z", privacyPolicyVersion: 1 }),
  );
  store.dispatch(setAnalytics(analyticsEnabled));
  return store;
};

const withFlags = (enabledFlags: readonly FeatureId[]) =>
  segment.setAnalyticsFeatureFlagMethod(<T extends FeatureId>(key: T): Features[T] | null =>
    enabledFlags.includes(key) ? ({ enabled: true } as Features[T]) : null,
  );

describe("segment addAccountDeviceIntent property", () => {
  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    segment.setAnalyticsFeatureFlagMethod(null);
    jest.useFakeTimers();
  });

  it.each([true, false])("sends addAccountDeviceIntent %s on every event", async enabled => {
    withFlags(enabled ? ["addAccountDeviceIntent"] : []);
    await segment.start(makeStore(true));
    mockTrack.mockClear();

    track("TestEvent", {});

    await waitFor(() =>
      expect(mockTrack).toHaveBeenCalledWith(
        "TestEvent",
        expect.objectContaining({ addAccountDeviceIntent: enabled }),
      ),
    );
  });

  it("sends addAccountDeviceIntent on a mandatory event while tracking is off", async () => {
    withFlags(["addAccountDeviceIntent"]);
    await segment.start(makeStore(false));
    mockTrack.mockClear();

    track("toggle_clicked", {}, { mandatory: true });

    await waitFor(() =>
      expect(mockTrack).toHaveBeenCalledWith(
        "toggle_clicked",
        expect.objectContaining({ addAccountDeviceIntent: true }),
      ),
    );
  });

  it("sets addAccountDeviceIntent on a mandatory identify call while tracking is off", async () => {
    withFlags(["addAccountDeviceIntent"]);
    await segment.start(makeStore(false));
    mockIdentify.mockClear();

    await segment.updateIdentify(undefined, true);

    expect(mockIdentify).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({ addAccountDeviceIntent: true }),
    );
  });

  it("sets addAccountDeviceIntent as a user property", async () => {
    withFlags(["addAccountDeviceIntent"]);
    await segment.start(makeStore(true));
    mockIdentify.mockClear();

    await segment.updateIdentify();

    expect(mockIdentify).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({ addAccountDeviceIntent: true }),
    );
  });
});
