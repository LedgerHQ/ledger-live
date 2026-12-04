import { SAVED_SETTINGS_UPGRADES, upgradeSavedSettings } from "./savedSettingsUpgrades";

const LEGACY_DAI_V2_ID = "ethereum/erc20/dai_stablecoin_v2_0";

describe("upgradeSavedSettings", () => {
  it("lists the upgrades in the order they run", () => {
    expect(SAVED_SETTINGS_UPGRADES.map(({ name }) => name)).toEqual([
      "counterValue ticker becomes a Ledger currency id",
      "starred DAI v2 token becomes the dai market coin",
    ]);
  });

  it("turns a legacy crypto counter value ticker into a Ledger currency id", () => {
    expect(upgradeSavedSettings({ counterValue: "BTC" })).toEqual({ counterValue: "bitcoin" });
  });

  it("keeps a fiat counter value as it is", () => {
    expect(upgradeSavedSettings({ counterValue: "USD" })).toEqual({ counterValue: "USD" });
  });

  it("replaces the starred DAI v2 token with the dai market coin, once", () => {
    expect(
      upgradeSavedSettings({ starredMarketCoins: ["bitcoin", LEGACY_DAI_V2_ID, "dai"] }),
    ).toEqual({ starredMarketCoins: ["bitcoin", "dai"] });
  });

  it("runs every upgrade on an old blob and keeps the other keys", () => {
    expect(
      upgradeSavedSettings({
        counterValue: "ETH",
        starredMarketCoins: [LEGACY_DAI_V2_ID],
        language: "fr",
      }),
    ).toEqual({ counterValue: "ethereum", starredMarketCoins: ["dai"], language: "fr" });
  });

  it("gives the same result when run twice", () => {
    const once = upgradeSavedSettings({
      counterValue: "BTC",
      starredMarketCoins: [LEGACY_DAI_V2_ID],
    });

    expect(upgradeSavedSettings(once)).toEqual(once);
  });

  it("does not change the loaded object", () => {
    const saved = { counterValue: "BTC", starredMarketCoins: [LEGACY_DAI_V2_ID] };
    const loaded = { counterValue: "BTC", starredMarketCoins: [LEGACY_DAI_V2_ID] };

    upgradeSavedSettings(saved);

    expect(saved).toEqual(loaded);
  });

  it("returns an empty blob for a first launch", () => {
    expect(upgradeSavedSettings({})).toEqual({});
  });

  it.each([null, undefined])("passes %s through", saved => {
    expect(upgradeSavedSettings(saved)).toBe(saved);
  });
});
