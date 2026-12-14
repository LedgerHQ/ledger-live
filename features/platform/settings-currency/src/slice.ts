import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SettingsCurrencyState } from "./types";

export const DEFAULT_COUNTERVALUE_TICKER = "USD";

export const settingsCurrencyInitialState: SettingsCurrencyState = {
  counterValue: DEFAULT_COUNTERVALUE_TICKER,
};

export const settingsCurrencySlice = createSlice({
  name: "settingsCurrency",
  initialState: settingsCurrencyInitialState,
  reducers: {
    setCounterValue: (state, action: PayloadAction<string>) => {
      state.counterValue = action.payload;
    },
    restoreSettingsCurrency: (state, action: PayloadAction<Partial<SettingsCurrencyState>>) => ({
      ...state,
      ...action.payload,
    }),
  },
  selectors: {
    selectCounterValue: (state): string => state.counterValue,
  },
});

export const { setCounterValue, restoreSettingsCurrency } = settingsCurrencySlice.actions;

export const { selectCounterValue } = settingsCurrencySlice.selectors;

export default settingsCurrencySlice.reducer;
