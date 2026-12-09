import settingsAssetManagement, {
  blacklistToken,
  setHideEmptyTokenAccounts,
  settingsAssetManagementInitialState,
  setCurrencySettings,
} from "@domain/entity-settings-asset-management";
import { savedSectionsState } from "./savedSectionsState";
import { composeSavedSettings, splitSavedSettings } from "./savedSettingsSections";

const btcUnit = { name: "bitcoin", code: "BTC", magnitude: 8 };

const stateOf = (assetManagement = settingsAssetManagementInitialState) =>
  savedSectionsState({ settingsAssetManagement: assetManagement });

const restore = (saved: Record<string, unknown>) =>
  splitSavedSettings(saved).sectionActions.reduce(
    settingsAssetManagement,
    settingsAssetManagementInitialState,
  );

describe("asset management section of the saved settings", () => {
  it("saves the values next to the legacy settings under their legacy keys", () => {
    const assetManagement = [
      setHideEmptyTokenAccounts(true),
      blacklistToken("token/a"),
      setCurrencySettings({ key: "BTC", value: { confirmationsNb: 3, unit: btcUnit } }),
    ].reduce(settingsAssetManagement, settingsAssetManagementInitialState);

    expect(composeSavedSettings(stateOf(assetManagement))).toMatchObject({
      theme: "dark",
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: true,
      hideSmallValueTokenOperations: false,
      blacklistedTokenIds: ["token/a"],
      currenciesSettings: { BTC: { confirmationsNb: 3, unit: btcUnit } },
      doNotAskAgainSkipMemo: false,
    });
  });

  it("keeps the saved values after an update", () => {
    const saved = {
      theme: "dark",
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: false,
      blacklistedTokenIds: ["token/a", "token/b"],
      currenciesSettings: { ETH: { confirmationsNb: 5 } },
      doNotAskAgainSkipMemo: true,
    };

    expect(splitSavedSettings(saved).legacy).toEqual({ theme: "dark" });
    expect(restore(saved)).toEqual({
      ...settingsAssetManagementInitialState,
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: false,
      blacklistedTokenIds: ["token/a", "token/b"],
      currenciesSettings: { ETH: { confirmationsNb: 5 } },
      doNotAskAgainSkipMemo: true,
    });
  });

  it("keeps the defaults for what is not saved", () => {
    expect(restore({ theme: "dark" })).toEqual(settingsAssetManagementInitialState);
  });

  it("ignores a saved value of the wrong type", () => {
    expect(restore({ hideEmptyTokenAccounts: "yes", blacklistedTokenIds: "token/a" })).toEqual(
      settingsAssetManagementInitialState,
    );
  });
});
