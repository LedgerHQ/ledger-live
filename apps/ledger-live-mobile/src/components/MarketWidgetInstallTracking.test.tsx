import React from "react";
import { AppState, NativeModules, Platform } from "react-native";
import { act, render } from "@testing-library/react-native";
import { track } from "@shared/analytics";
import { MarketWidgetInstallTracking } from "./MarketWidgetInstallTracking";

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
}));

const mockedTrack = jest.mocked(track);
const syncInstalledWidgets = jest.fn();
const addEventListener = jest.spyOn(AppState, "addEventListener");

const settle = () => act(async () => undefined);

describe("MarketWidgetInstallTracking", () => {
  beforeEach(() => {
    mockedTrack.mockReset();
    syncInstalledWidgets.mockReset().mockResolvedValue({ added: [], removed: [] });
    addEventListener.mockClear();
    NativeModules.MarketWidgetSettingsModule = { syncInstalledWidgets };
    Platform.OS = "ios";
  });

  afterEach(() => {
    delete NativeModules.MarketWidgetSettingsModule;
  });

  it("tracks each added and removed widget with its kind and size only", async () => {
    syncInstalledWidgets.mockResolvedValue({
      added: [
        { widget: "market", size: "small" },
        { widget: "market", size: "small" },
      ],
      removed: [{ widget: "market", size: "xlarge" }],
    });

    render(<MarketWidgetInstallTracking />);
    await settle();

    expect(mockedTrack.mock.calls).toEqual([
      ["widget_added", { widget: "market", size: "small" }],
      ["widget_added", { widget: "market", size: "small" }],
      ["widget_removed", { widget: "market", size: "xlarge" }],
    ]);
  });

  it("checks again when the app comes back to the foreground", async () => {
    render(<MarketWidgetInstallTracking />);
    await settle();
    const onChange = addEventListener.mock.calls[0]?.[1];
    syncInstalledWidgets.mockResolvedValueOnce({
      added: [{ widget: "market", size: "large" }],
      removed: [],
    });

    onChange?.("background");
    await settle();
    expect(syncInstalledWidgets).toHaveBeenCalledTimes(1);

    onChange?.("active");
    await settle();
    expect(syncInstalledWidgets).toHaveBeenCalledTimes(2);
    expect(mockedTrack).toHaveBeenCalledWith("widget_added", { widget: "market", size: "large" });
  });

  it("does not report the same change twice when two checks overlap", async () => {
    const pendingSyncs: Array<(changes: unknown) => void> = [];
    syncInstalledWidgets.mockReturnValue(new Promise(resolve => pendingSyncs.push(resolve)));

    render(<MarketWidgetInstallTracking />);
    addEventListener.mock.calls[0]?.[1]("active");
    pendingSyncs[0]?.({ added: [{ widget: "market", size: "small" }], removed: [] });
    await settle();

    expect(syncInstalledWidgets).toHaveBeenCalledTimes(1);
    expect(mockedTrack).toHaveBeenCalledTimes(1);
  });

  it("stays silent when WidgetKit cannot be read", async () => {
    syncInstalledWidgets.mockRejectedValue(new Error("unavailable"));

    render(<MarketWidgetInstallTracking />);
    await settle();

    expect(mockedTrack).not.toHaveBeenCalled();
  });

  it("tracks Android widgets the same way", async () => {
    Platform.OS = "android";
    syncInstalledWidgets.mockResolvedValue({
      added: [{ widget: "balance", size: "large" }],
      removed: [],
    });

    render(<MarketWidgetInstallTracking />);
    await settle();

    expect(mockedTrack).toHaveBeenCalledWith("widget_added", { widget: "balance", size: "large" });
  });

  it("does nothing when the app has no widget module", async () => {
    delete NativeModules.MarketWidgetSettingsModule;

    render(<MarketWidgetInstallTracking />);
    await settle();

    expect(mockedTrack).not.toHaveBeenCalled();
  });
});
