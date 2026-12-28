import type { State } from "~/reducers/types";
import { createElement } from "react";
import { render as renderComponent, renderHook, screen } from "@tests/test-renderer";
import { track } from "@shared/analytics";
import { DEFAULT_ZCASH_PRIVATE_INFO } from "@ledgerhq/coin-zcash/constants";
import {
  getDurationBucket,
  getEnableFailureReason,
  markFirstSyncFailed,
  markPrivateBalanceEnabled,
  useZcashFirstSyncTracking,
  ZcashFirstSyncTracking,
  ZCASH_PRIVATE_BALANCE_FIRST_SYNC_COMPLETED,
  ZCASH_PRIVATE_BALANCE_FIRST_SYNC_FAILED,
} from "../zcashActivationTracking";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const named = (name: string) => Object.assign(new Error("x"), { name });

describe("getEnableFailureReason", () => {
  it.each([
    ["UserRefusedOnDevice", "user_refused"],
    ["DisconnectedDevice", "device_error"],
    ["LockedDeviceError", "device_error"],
    ["WrongAppForCurrency", "app_error"],
    ["UpdateYourApp", "app_error"],
    ["SomethingElse", "unknown"],
  ])("maps %s to %s", (name, reason) => {
    expect(getEnableFailureReason(named(name))).toBe(reason);
  });

  it("returns unknown for a value without a name", () => {
    expect(getEnableFailureReason(undefined)).toBe("unknown");
  });
});

describe("getDurationBucket", () => {
  it.each([
    [0, "under_5m"],
    [5 * 60_000, "5m_30m"],
    [30 * 60_000, "30m_2h"],
    [120 * 60_000, "2h_6h"],
    [360 * 60_000, "over_6h"],
  ])("buckets %p ms as %s", (ms, bucket) => {
    expect(getDurationBucket(ms)).toBe(bucket);
  });
});

describe("first sync tracking", () => {
  const accountWith = (id: string, privateInfo: object) =>
    ({
      id,
      type: "Account",
      privateInfo: { ...DEFAULT_ZCASH_PRIVATE_INFO, ...privateInfo },
    }) as never;

  const render = (accounts: unknown[]) =>
    renderHook(() => useZcashFirstSyncTracking(), {
      overrideInitialState: (state: State) => ({
        ...state,
        accounts: { ...state.accounts, active: accounts as State["accounts"]["active"] },
      }),
    });

  beforeEach(() => jest.mocked(track).mockClear());

  it("reports completion once", () => {
    markPrivateBalanceEnabled("acc-done", Date.now());
    const { rerender } = render([accountWith("acc-done", { syncState: "complete" })]);
    rerender({});

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      ZCASH_PRIVATE_BALANCE_FIRST_SYNC_COMPLETED,
      expect.objectContaining({ currency: "zcash", durationBucket: "under_5m" }),
    );
  });

  it("reports a failure when the sync stopped with an error", () => {
    markPrivateBalanceEnabled("acc-failed", Date.now());
    render([accountWith("acc-failed", { syncState: "stopped", lastSyncError: "boom" })]);

    expect(track).toHaveBeenCalledWith(
      ZCASH_PRIVATE_BALANCE_FIRST_SYNC_FAILED,
      expect.objectContaining({ reason: "sync_error" }),
    );
  });

  it("keeps waiting after a user stop", () => {
    markPrivateBalanceEnabled("acc-stop", Date.now());
    render([accountWith("acc-stop", { syncState: "stopped", lastSyncError: null })]);

    expect(track).not.toHaveBeenCalled();
  });

  it("forgets an account that was removed before its first sync", () => {
    markPrivateBalanceEnabled("acc-gone", Date.now());
    render([]);
    render([accountWith("acc-gone", { syncState: "complete" })]);

    expect(track).not.toHaveBeenCalled();
  });

  it("reports nothing when no activation is pending", () => {
    render([accountWith("acc-idle", { syncState: "complete" })]);

    expect(track).not.toHaveBeenCalled();
  });

  it("reports nothing for a failure marked by hand without an activation", () => {
    markFirstSyncFailed("acc-never");

    expect(track).not.toHaveBeenCalled();
  });

  it("reports a failure marked by hand once", () => {
    markPrivateBalanceEnabled("acc-hand", Date.now());
    markFirstSyncFailed("acc-hand");
    markFirstSyncFailed("acc-hand");

    expect(track).toHaveBeenCalledTimes(1);
  });
});

describe("ZcashFirstSyncTracking", () => {
  it("renders nothing", () => {
    renderComponent(createElement(ZcashFirstSyncTracking));

    expect(screen.toJSON()).toBeNull();
  });
});
