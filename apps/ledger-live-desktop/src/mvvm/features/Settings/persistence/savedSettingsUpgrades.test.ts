import { SAVED_SETTINGS_UPGRADES, upgradeSavedSettings } from "./savedSettingsUpgrades";

describe("upgradeSavedSettings", () => {
  it("moves a crypto counter value ticker to its Ledger id", () => {
    const { counterValue } = upgradeSavedSettings({ counterValue: "BTC" });

    expect(counterValue).toBe("bitcoin");
  });

  it("keeps a fiat counter value", () => {
    expect(upgradeSavedSettings({ counterValue: "USD" })).toEqual({
      counterValue: "USD",
    });
  });

  it("drops the saved supported counter values", () => {
    expect(
      upgradeSavedSettings({ supportedCounterValues: [{ value: "USD" }], theme: "dark" }),
    ).toEqual({
      theme: "dark",
    });
  });

  it.each([true, false])("renames sentryLogs %s to crashReporting", sentryLogs => {
    expect(upgradeSavedSettings({ sentryLogs })).toEqual({ crashReporting: sentryLogs });
  });

  it("keeps crashReporting when both are saved", () => {
    expect(upgradeSavedSettings({ sentryLogs: true, crashReporting: false })).toEqual({
      sentryLogs: true,
      crashReporting: false,
    });
  });

  it("drops the collapsed sidebar", () => {
    expect(upgradeSavedSettings({ sidebarCollapsed: true, theme: "light" })).toEqual({
      theme: "light",
    });
  });

  it("runs the steps in order on an old blob", () => {
    expect(
      upgradeSavedSettings({
        counterValue: "ETH",
        supportedCounterValues: [],
        sentryLogs: false,
        sidebarCollapsed: true,
        theme: "dark",
      }),
    ).toEqual({
      counterValue: "ethereum",
      crashReporting: false,
      theme: "dark",
    });
  });

  it("is idempotent", () => {
    const once = upgradeSavedSettings({ counterValue: "BTC", sentryLogs: true });

    expect(upgradeSavedSettings(once)).toEqual(once);
  });

  it("keeps unknown keys", () => {
    expect(upgradeSavedSettings({ somethingNew: 1 })).toEqual({ somethingNew: 1 });
  });

  it("does not mutate its input", () => {
    const saved = Object.freeze({ counterValue: "BTC", sentryLogs: true, sidebarCollapsed: true });

    expect(() => upgradeSavedSettings(saved)).not.toThrow();
    expect(saved).toEqual({ counterValue: "BTC", sentryLogs: true, sidebarCollapsed: true });
  });

  it("accepts an empty blob", () => {
    expect(upgradeSavedSettings({})).toEqual({});
  });

  it("names every step once", () => {
    const names = SAVED_SETTINGS_UPGRADES.map(step => step.name);

    expect(new Set(names).size).toBe(names.length);
  });
});
