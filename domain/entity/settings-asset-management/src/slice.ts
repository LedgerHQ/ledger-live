import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CurrencySettings, SettingsAssetManagementState } from "./types";

export const settingsAssetManagementInitialState: SettingsAssetManagementState = {
  hideEmptyTokenAccounts: false,
  filterTokenOperationsZeroAmount: true,
  hideSmallValueTokenOperations: false,
  blacklistedTokenIds: [],
  currenciesSettings: {},
  doNotAskAgainSkipMemo: false,
};

export const settingsAssetManagementSlice = createSlice({
  name: "settingsAssetManagement",
  initialState: settingsAssetManagementInitialState,
  reducers: {
    setHideEmptyTokenAccounts: (state, action: PayloadAction<boolean>) => {
      state.hideEmptyTokenAccounts = action.payload;
    },
    setFilterTokenOperationsZeroAmount: (state, action: PayloadAction<boolean>) => {
      state.filterTokenOperationsZeroAmount = action.payload;
    },
    setHideSmallValueTokenOperations: (state, action: PayloadAction<boolean>) => {
      state.hideSmallValueTokenOperations = action.payload;
    },
    blacklistToken: (state, action: PayloadAction<string>) => {
      state.blacklistedTokenIds = [...new Set([...state.blacklistedTokenIds, action.payload])];
    },
    showToken: (state, action: PayloadAction<string>) => {
      state.blacklistedTokenIds = state.blacklistedTokenIds.filter(id => id !== action.payload);
    },
    /** Replaces the settings of a currency ticker. */
    setCurrencySettings: (
      state,
      action: PayloadAction<Readonly<{ key: string; value: CurrencySettings }>>,
    ) => {
      state.currenciesSettings[action.payload.key] = action.payload.value;
    },
    /** Merges a patch into the settings of a currency ticker. */
    updateCurrencySettings: (
      state,
      action: PayloadAction<Readonly<{ ticker: string; patch: Partial<CurrencySettings> }>>,
    ) => {
      state.currenciesSettings[action.payload.ticker] = {
        ...state.currenciesSettings[action.payload.ticker],
        ...action.payload.patch,
      };
    },
    setDoNotAskAgainSkipMemo: (state, action: PayloadAction<boolean>) => {
      state.doNotAskAgainSkipMemo = action.payload;
    },
    restoreSettingsAssetManagement: (
      state,
      action: PayloadAction<Partial<SettingsAssetManagementState>>,
    ) => ({ ...state, ...action.payload }),
  },
  selectors: {
    selectHideEmptyTokenAccounts: (state): boolean => state.hideEmptyTokenAccounts,
    selectFilterTokenOperationsZeroAmount: (state): boolean =>
      state.filterTokenOperationsZeroAmount,
    selectHideSmallValueTokenOperations: (state): boolean => state.hideSmallValueTokenOperations,
    selectBlacklistedTokenIds: (state): string[] => state.blacklistedTokenIds,
    selectCurrenciesSettings: (state): SettingsAssetManagementState["currenciesSettings"] =>
      state.currenciesSettings,
    selectDoNotAskAgainSkipMemo: (state): boolean => state.doNotAskAgainSkipMemo,
  },
});

export const {
  setHideEmptyTokenAccounts,
  setFilterTokenOperationsZeroAmount,
  setHideSmallValueTokenOperations,
  blacklistToken,
  showToken,
  setCurrencySettings,
  updateCurrencySettings,
  setDoNotAskAgainSkipMemo,
  restoreSettingsAssetManagement,
} = settingsAssetManagementSlice.actions;

export const {
  selectHideEmptyTokenAccounts,
  selectFilterTokenOperationsZeroAmount,
  selectHideSmallValueTokenOperations,
  selectBlacklistedTokenIds,
  selectCurrenciesSettings,
  selectDoNotAskAgainSkipMemo,
} = settingsAssetManagementSlice.selectors;

export default settingsAssetManagementSlice.reducer;
