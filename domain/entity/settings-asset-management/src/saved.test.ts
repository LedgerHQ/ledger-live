import {
  SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS,
  settingsAssetManagementFromSaved,
  settingsAssetManagementToSaved,
} from "./saved";
import { mockSettingsAssetManagement } from "./schema.mock";

describe("saved asset management settings", () => {
  it("keeps the saved key names of the legacy settings", () => {
    expect(SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS).toEqual([
      "hideEmptyTokenAccounts",
      "filterTokenOperationsZeroAmount",
      "hideSmallValueTokenOperations",
      "blacklistedTokenIds",
      "currenciesSettings",
      "doNotAskAgainSkipMemo",
    ]);
  });

  it("restores what it saved", () => {
    const state = mockSettingsAssetManagement({
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: false,
      blacklistedTokenIds: ["a", "b"],
      currenciesSettings: {
        BTC: { confirmationsNb: 3, unit: { name: "sat", code: "sat", magnitude: 0 } },
      },
      doNotAskAgainSkipMemo: true,
    });

    expect(settingsAssetManagementFromSaved(settingsAssetManagementToSaved(state))).toEqual(state);
  });

  it("restores a ticker settings saved with a single value", () => {
    expect(
      settingsAssetManagementFromSaved({ currenciesSettings: { ETH: { confirmationsNb: 5 } } }),
    ).toEqual({ currenciesSettings: { ETH: { confirmationsNb: 5 } } });
  });

  it("restores only the keys it knows and ignores a value of the wrong type", () => {
    expect(
      settingsAssetManagementFromSaved({
        hideEmptyTokenAccounts: "yes",
        blacklistedTokenIds: ["a", 1],
        doNotAskAgainSkipMemo: true,
        theme: "dark",
      }),
    ).toEqual({ doNotAskAgainSkipMemo: true });
  });

  it("restores nothing from an empty blob", () => {
    expect(settingsAssetManagementFromSaved({})).toEqual({});
  });
});
