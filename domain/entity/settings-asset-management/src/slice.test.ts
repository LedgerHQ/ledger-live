import reducer, {
  blacklistToken,
  restoreSettingsAssetManagement,
  selectBlacklistedTokenIds,
  selectCurrenciesSettings,
  selectDoNotAskAgainSkipMemo,
  selectFilterTokenOperationsZeroAmount,
  selectHideEmptyTokenAccounts,
  selectHideSmallValueTokenOperations,
  setCurrencySettings,
  setDoNotAskAgainSkipMemo,
  setFilterTokenOperationsZeroAmount,
  setHideEmptyTokenAccounts,
  setHideSmallValueTokenOperations,
  settingsAssetManagementInitialState,
  showToken,
  updateCurrencySettings,
} from "./slice";
import { mockSettingsAssetManagementSliceState } from "./slice.mock";

const btcUnit = { name: "bitcoin", code: "BTC", magnitude: 8 };
const satUnit = { name: "satoshi", code: "sat", magnitude: 0 };

describe("settingsAssetManagement slice", () => {
  it("starts with the legacy defaults of both apps", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      hideEmptyTokenAccounts: false,
      filterTokenOperationsZeroAmount: true,
      hideSmallValueTokenOperations: false,
      blacklistedTokenIds: [],
      currenciesSettings: {},
      doNotAskAgainSkipMemo: false,
    });
  });

  it("changes each toggle on its own", () => {
    let state = reducer(undefined, setHideEmptyTokenAccounts(true));
    state = reducer(state, setFilterTokenOperationsZeroAmount(false));
    state = reducer(state, setHideSmallValueTokenOperations(true));
    state = reducer(state, setDoNotAskAgainSkipMemo(true));

    expect(state).toEqual({
      ...settingsAssetManagementInitialState,
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: false,
      hideSmallValueTokenOperations: true,
      doNotAskAgainSkipMemo: true,
    });
  });

  it("hides a token once and shows it again", () => {
    let state = reducer(undefined, blacklistToken("token/a"));
    state = reducer(state, blacklistToken("token/b"));
    state = reducer(state, blacklistToken("token/a"));
    expect(state.blacklistedTokenIds).toEqual(["token/a", "token/b"]);

    state = reducer(state, showToken("token/a"));
    expect(state.blacklistedTokenIds).toEqual(["token/b"]);
  });

  it("replaces the settings of a ticker", () => {
    let state = reducer(
      undefined,
      setCurrencySettings({ key: "BTC", value: { confirmationsNb: 3, unit: btcUnit } }),
    );
    state = reducer(
      state,
      setCurrencySettings({ key: "BTC", value: { confirmationsNb: 6, unit: satUnit } }),
    );

    expect(state.currenciesSettings).toEqual({ BTC: { confirmationsNb: 6, unit: satUnit } });
  });

  it("merges a patch into the settings of a ticker", () => {
    let state = reducer(
      undefined,
      updateCurrencySettings({ ticker: "ETH", patch: { confirmationsNb: 4 } }),
    );
    state = reducer(state, updateCurrencySettings({ ticker: "ETH", patch: { unit: btcUnit } }));

    expect(state.currenciesSettings).toEqual({ ETH: { confirmationsNb: 4, unit: btcUnit } });
  });

  it("restores saved values and keeps the others", () => {
    expect(
      reducer(undefined, restoreSettingsAssetManagement({ blacklistedTokenIds: ["x"] })),
    ).toEqual({
      ...settingsAssetManagementInitialState,
      blacklistedTokenIds: ["x"],
    });
  });

  it("reads each value through its selector", () => {
    const root = mockSettingsAssetManagementSliceState({
      hideEmptyTokenAccounts: true,
      blacklistedTokenIds: ["t"],
      currenciesSettings: { BTC: { confirmationsNb: 2, unit: btcUnit } },
      doNotAskAgainSkipMemo: true,
    });

    expect(selectHideEmptyTokenAccounts(root)).toBe(true);
    expect(selectFilterTokenOperationsZeroAmount(root)).toBe(true);
    expect(selectHideSmallValueTokenOperations(root)).toBe(false);
    expect(selectBlacklistedTokenIds(root)).toEqual(["t"]);
    expect(selectCurrenciesSettings(root)).toEqual({ BTC: { confirmationsNb: 2, unit: btcUnit } });
    expect(selectDoNotAskAgainSkipMemo(root)).toBe(true);
  });
});
