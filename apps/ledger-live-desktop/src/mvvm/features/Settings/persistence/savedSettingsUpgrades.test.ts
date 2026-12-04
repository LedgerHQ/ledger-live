import { SAVED_SETTINGS_UPGRADES, upgradeSavedSettings } from "./savedSettingsUpgrades";

describe("upgradeSavedSettings", () => {
  it("lists the upgrades in the order they run", () => {
    expect(SAVED_SETTINGS_UPGRADES.map(({ name }) => name)).toEqual([
      "counterValue ticker becomes a Ledger currency id",
      "supportedCounterValues is derived at runtime",
      "sentryLogs becomes crashReporting (LIVE-34932)",
      "sidebarCollapsed is session-only",
    ]);
  });

  it("turns a legacy crypto counter value ticker into a Ledger currency id", () => {
    expect(upgradeSavedSettings({ counterValue: "BTC" })).toEqual({ counterValue: "bitcoin" });
  });

  it("keeps a fiat counter value as it is", () => {
    expect(upgradeSavedSettings({ counterValue: "USD" })).toEqual({ counterValue: "USD" });
  });

  it("drops the saved supported counter values", () => {
    expect(upgradeSavedSettings({ supportedCounterValues: [{ value: "USD" }] })).toEqual({});
  });

  it.each([
    [true, true],
    [false, false],
  ])("moves sentryLogs %s to crashReporting %s", (sentryLogs, crashReporting) => {
    expect(upgradeSavedSettings({ sentryLogs })).toEqual({ crashReporting });
  });

  it("keeps crashReporting when it is already saved", () => {
    expect(upgradeSavedSettings({ sentryLogs: true, crashReporting: false })).toEqual({
      sentryLogs: true,
      crashReporting: false,
    });
  });

  it("drops the saved sidebar collapse", () => {
    expect(upgradeSavedSettings({ sidebarCollapsed: true })).toEqual({});
  });

  it("runs every upgrade on an old blob and keeps the other keys", () => {
    const saved = {
      counterValue: "ETH",
      supportedCounterValues: [],
      sentryLogs: true,
      sidebarCollapsed: true,
      language: "fr",
    };

    expect(upgradeSavedSettings(saved)).toEqual({
      counterValue: "ethereum",
      crashReporting: true,
      language: "fr",
    });
  });

  it("gives the same result when run twice", () => {
    const once = upgradeSavedSettings({ counterValue: "BTC", sentryLogs: false, theme: "dark" });

    expect(upgradeSavedSettings(once)).toEqual(once);
  });

  it("does not change the loaded object", () => {
    const saved = { counterValue: "BTC", sentryLogs: true, sidebarCollapsed: true };
    const loaded = { ...saved };

    upgradeSavedSettings(saved);

    expect(saved).toEqual(loaded);
  });

  it("returns an empty blob for a first launch", () => {
    expect(upgradeSavedSettings({})).toEqual({});
  });
});
