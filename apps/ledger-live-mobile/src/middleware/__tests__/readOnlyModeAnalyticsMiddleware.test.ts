import { configureStore } from "@reduxjs/toolkit";
import { track } from "@shared/analytics";
import { READ_ONLY_MODE_EXITED_EVENT } from "@features/platform-device-onboarding-analytics";
import {
  exitReadOnlyMode,
  exitReadOnlyModeFromSourceFlow,
  forceSetReadOnlyMode,
  importSettings,
  setIsOnboardingFlow,
  setReadOnlyMode,
} from "~/actions/settings";
import reducers from "~/reducers";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import {
  readOnlyModeAnalyticsMiddleware,
  setOnReadOnlyModeExitedIdentify,
} from "../readOnlyModeAnalyticsMiddleware";

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
}));

const createTestStore = () =>
  configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }).concat(readOnlyModeAnalyticsMiddleware),
  });

describe("readOnlyModeAnalyticsMiddleware (LWM)", () => {
  const mockIdentify = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    setOnReadOnlyModeExitedIdentify(mockIdentify);
  });

  afterEach(() => {
    setOnReadOnlyModeExitedIdentify(null);
  });

  it("should ignore setReadOnlyMode(true) once readOnlyModeEnabled is false", () => {
    const store = createTestStore();

    store.dispatch(exitReadOnlyMode("device_connection"));
    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);

    store.dispatch(setReadOnlyMode(true));
    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
  });

  it("should allow forceSetReadOnlyMode(true) in debug without tracking readonly_mode_exited", () => {
    const store = createTestStore();

    store.dispatch(forceSetReadOnlyMode(false));
    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
    expect(track).not.toHaveBeenCalled();
    expect(mockIdentify).not.toHaveBeenCalled();

    store.dispatch(forceSetReadOnlyMode(true));
    expect(readOnlyModeEnabledSelector(store.getState())).toBe(true);
    expect(track).not.toHaveBeenCalled();
    expect(mockIdentify).not.toHaveBeenCalled();
  });

  it("should track readonly_mode_exited and call identify once after state becomes false", () => {
    const store = createTestStore();
    let readOnlyDuringTrack: boolean | undefined;
    let readOnlyDuringIdentify: boolean | undefined;

    jest.mocked(track).mockImplementation(async () => {
      readOnlyDuringTrack = readOnlyModeEnabledSelector(store.getState());
    });
    mockIdentify.mockImplementation(() => {
      readOnlyDuringIdentify = readOnlyModeEnabledSelector(store.getState());
    });

    store.dispatch(exitReadOnlyMode("seeded_onboarding"));

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
    expect(readOnlyDuringTrack).toBe(false);
    expect(readOnlyDuringIdentify).toBe(false);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "seeded_onboarding",
    });
    expect(mockIdentify).toHaveBeenCalledTimes(1);

    store.dispatch(exitReadOnlyMode("wallet_sync"));

    expect(track).toHaveBeenCalledTimes(1);
    expect(mockIdentify).toHaveBeenCalledTimes(1);
  });

  it("should not track readonly_mode_exited when hydrating readOnlyModeEnabled: false via importSettings", () => {
    const store = createTestStore();

    store.dispatch(importSettings({ readOnlyModeEnabled: false }));

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
    expect(track).not.toHaveBeenCalled();
    expect(mockIdentify).not.toHaveBeenCalled();
  });

  it("should map ledger_sync sourceFlow to wallet_sync on exitReadOnlyModeFromSourceFlow", () => {
    const store = createTestStore();

    store.dispatch(exitReadOnlyModeFromSourceFlow("ledger_sync"));

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "wallet_sync",
    });
    expect(mockIdentify).toHaveBeenCalledTimes(1);
  });

  it("should keep read-only mode enabled and not track when sourceFlow is debug or onboarding", () => {
    const store = createTestStore();

    store.dispatch(exitReadOnlyModeFromSourceFlow("debug"));
    store.dispatch(exitReadOnlyModeFromSourceFlow("onboarding"));

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(true);
    expect(track).not.toHaveBeenCalled();
    expect(mockIdentify).not.toHaveBeenCalled();
  });

  it("should attribute sync_onboarding when isOnboardingFlow is true on exitReadOnlyModeFromSourceFlow", () => {
    const store = createTestStore();
    store.dispatch(setIsOnboardingFlow(true));

    store.dispatch(exitReadOnlyModeFromSourceFlow("receive"));

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, {
      source: "sync_onboarding",
    });
    expect(mockIdentify).toHaveBeenCalledTimes(1);
  });
});
