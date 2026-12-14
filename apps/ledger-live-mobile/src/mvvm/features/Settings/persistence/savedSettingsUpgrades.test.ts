import { SAVED_SETTINGS_UPGRADES, upgradeSavedSettings } from "./savedSettingsUpgrades";

describe("upgradeSavedSettings", () => {
  it("moves a crypto counter value ticker to its Ledger id", () => {
    expect(upgradeSavedSettings({ counterValue: "BTC" })).toEqual({
      counterValue: "bitcoin",
    });
  });

  it("moves the starred DAI v2 token to the dai market coin without duplicating it", () => {
    const starredMarketCoins = ["bitcoin", "ethereum/erc20/dai_stablecoin_v2_0", "dai", "ethereum"];

    expect(upgradeSavedSettings({ starredMarketCoins })).toEqual({
      starredMarketCoins: ["bitcoin", "dai", "ethereum"],
    });
  });

  it("runs both steps on an old blob and keeps the other keys", () => {
    expect(
      upgradeSavedSettings({
        counterValue: "ETH",
        starredMarketCoins: ["bitcoin", "ethereum/erc20/dai_stablecoin_v2_0"],
        theme: "dark",
      }),
    ).toEqual({
      counterValue: "ethereum",
      starredMarketCoins: ["bitcoin", "dai"],
      theme: "dark",
    });
  });

  it("is idempotent", () => {
    const once = upgradeSavedSettings({
      counterValue: "BTC",
      starredMarketCoins: ["ethereum/erc20/dai_stablecoin_v2_0"],
    });

    expect(upgradeSavedSettings(once)).toEqual(once);
  });

  it("ignores a starred coins value that is not a list", () => {
    expect(upgradeSavedSettings({ starredMarketCoins: "bitcoin" })).toEqual({
      starredMarketCoins: "bitcoin",
    });
  });

  it("keeps unknown keys and accepts an empty blob", () => {
    expect(upgradeSavedSettings({ somethingNew: 1 })).toEqual({ somethingNew: 1 });
    expect(upgradeSavedSettings({})).toEqual({});
  });

  it("does not mutate its input", () => {
    const saved = Object.freeze({
      counterValue: "BTC",
      starredMarketCoins: Object.freeze(["bitcoin"]),
    });

    expect(() => upgradeSavedSettings(saved)).not.toThrow();
  });

  it("passes a missing blob through", () => {
    expect(upgradeSavedSettings(null)).toBeNull();
    expect(upgradeSavedSettings(undefined)).toBeUndefined();
  });

  it("names every step once", () => {
    const names = SAVED_SETTINGS_UPGRADES.map(step => step.name);

    expect(new Set(names).size).toBe(names.length);
  });
});
