/**
 * Tests for readOnlyMode analytics: readOnlyMode is included in track()
 * extraProperties at runtime via getMandatoryProperties → readOnlyModeEnabledSelector(state).
 */
import { track } from "@shared/analytics";
import { waitFor } from "@testing-library/react-native";
import { configureStore } from "@reduxjs/toolkit";
import reducers from "~/reducers";
import type { AppStore } from "~/reducers";
import {
  forceSetReadOnlyMode,
  setAnalytics,
  setAnalyticsConsentInfo,
  setReadOnlyMode,
} from "~/actions/settings";
import * as segment from "../segment";

jest.unmock("../segment");
jest.unmock("@shared/analytics");

const { _trackMock: mockTrack } = require("@segment/analytics-react-native") as {
  _trackMock: jest.Mock;
};

const analyticsConsentInfo = {
  consentDate: "2026-04-29T00:00:00.000Z",
  privacyPolicyVersion: 1,
};

const makeStore = (): AppStore =>
  configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }),
  }) as AppStore;

describe("segment readOnlyMode", () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    jest.useFakeTimers();
  });

  let store: AppStore;

  beforeEach(() => {
    jest.clearAllMocks();
    store = makeStore();
    store.dispatch(setAnalyticsConsentInfo(analyticsConsentInfo));
    store.dispatch(setAnalytics(true));
  });

  it("track() includes readOnlyMode from state at runtime (default true)", async () => {
    await segment.start(store);
    mockTrack.mockClear();

    track("TestEvent", {});

    await waitFor(() =>
      expect(mockTrack).toHaveBeenCalledWith(
        "TestEvent",
        expect.objectContaining({ readOnlyMode: true }),
      ),
    );
  });

  it("track() includes readOnlyMode from state at runtime after setReadOnlyMode(false)", async () => {
    await segment.start(store);
    store.dispatch(setReadOnlyMode(false));
    mockTrack.mockClear();

    track("TestEvent", {});

    await waitFor(() =>
      expect(mockTrack).toHaveBeenCalledWith(
        "TestEvent",
        expect.objectContaining({ readOnlyMode: false }),
      ),
    );
  });

  it("track() includes readOnlyMode from state at runtime after forceSetReadOnlyMode(true)", async () => {
    await segment.start(store);
    store.dispatch(setReadOnlyMode(false));
    store.dispatch(forceSetReadOnlyMode(true));
    mockTrack.mockClear();

    track("TestEvent", {});

    await waitFor(() =>
      expect(mockTrack).toHaveBeenCalledWith(
        "TestEvent",
        expect.objectContaining({ readOnlyMode: true }),
      ),
    );
  });

  it("track() includes analyticsInfo from consent state", async () => {
    await segment.start(store);
    mockTrack.mockClear();

    track("TestEvent", {});

    await waitFor(() =>
      expect(mockTrack).toHaveBeenCalledWith(
        "TestEvent",
        expect.objectContaining({ analyticsInfo: analyticsConsentInfo }),
      ),
    );
  });
});
