import { track } from "@shared/analytics";
import {
  SETTINGS_TRACKING_PAGES,
  trackSettingChanged,
  trackSettingsButton,
  trackSettingsToggle,
} from "./settingsTracking";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

beforeEach(() => jest.mocked(track).mockClear());

describe("trackSettingChanged", () => {
  it("sends setting_changed with the new and previous values", () => {
    trackSettingChanged({
      setting: "theme",
      value: "dark",
      previousValue: "light",
      page: SETTINGS_TRACKING_PAGES.general,
    });

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "setting_changed",
        {
          setting: "theme",
          value: "dark",
          previousValue: "light",
          page: "Page Settings General",
        },
      ],
    ]);
  });

  it("sends nothing when the current value is picked again", () => {
    trackSettingChanged({
      setting: "currency",
      value: "EUR",
      previousValue: "EUR",
      page: SETTINGS_TRACKING_PAGES.general,
    });

    expect(track).not.toHaveBeenCalled();
  });
});

describe("trackSettingsToggle", () => {
  it("sends toggle_clicked with the new state", () => {
    trackSettingsToggle({
      toggle: "hide balance",
      enabled: true,
      page: SETTINGS_TRACKING_PAGES.security,
    });

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle: "hide balance", enabled: true, page: "Page Settings Security" },
        { mandatory: false },
      ],
    ]);
  });

  it("forwards the mandatory option", () => {
    trackSettingsToggle(
      { toggle: "app performance", enabled: false, page: SETTINGS_TRACKING_PAGES.privacy },
      { mandatory: true },
    );

    expect(jest.mocked(track).mock.calls[0]?.[2]).toEqual({ mandatory: true });
  });
});

describe("trackSettingsButton", () => {
  it("sends button_clicked with the page", () => {
    trackSettingsButton({ button: "ledger sync", page: SETTINGS_TRACKING_PAGES.general });

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button: "ledger sync", page: "Page Settings General" }],
    ]);
  });
});
