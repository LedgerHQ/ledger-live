import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SettingsSecurityState } from "./types";

export const settingsSecurityInitialState: SettingsSecurityState = {
  hideBalance: false,
  mevProtection: true,
  autoLockTimeout: 10,
};

export const settingsSecuritySlice = createSlice({
  name: "settingsSecurity",
  initialState: settingsSecurityInitialState,
  reducers: {
    setHideBalance: (state, action: PayloadAction<boolean>) => {
      state.hideBalance = action.payload;
    },
    setMevProtection: (state, action: PayloadAction<boolean>) => {
      state.mevProtection = action.payload;
    },
    setAutoLockTimeout: (state, action: PayloadAction<number>) => {
      state.autoLockTimeout = action.payload;
    },
    restoreSettingsSecurity: (state, action: PayloadAction<Partial<SettingsSecurityState>>) => ({
      ...state,
      ...action.payload,
    }),
  },
  selectors: {
    selectHideBalance: (state): boolean => state.hideBalance,
    selectMevProtection: (state): boolean => state.mevProtection,
    selectAutoLockTimeout: (state): number => state.autoLockTimeout,
  },
});

export const { setHideBalance, setMevProtection, setAutoLockTimeout, restoreSettingsSecurity } =
  settingsSecuritySlice.actions;

export const { selectHideBalance, selectMevProtection, selectAutoLockTimeout } =
  settingsSecuritySlice.selectors;

export default settingsSecuritySlice.reducer;
