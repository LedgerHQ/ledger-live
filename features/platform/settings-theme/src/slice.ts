import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { OsTheme, SettingsThemeState, Theme } from "./types";

export const settingsThemeInitialState: SettingsThemeState = {
  theme: "dark",
  osTheme: null,
};

export const settingsThemeSlice = createSlice({
  name: "settingsTheme",
  initialState: settingsThemeInitialState,
  reducers: {
    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload;
    },
    setOsTheme: (state, action: PayloadAction<OsTheme | null>) => {
      state.osTheme = action.payload;
    },
    restoreSettingsTheme: (state, action: PayloadAction<Partial<SettingsThemeState>>) => ({
      ...state,
      ...action.payload,
    }),
  },
  selectors: {
    selectTheme: (state): Theme => state.theme,
    selectOsTheme: (state): OsTheme | null => state.osTheme,
  },
});

export const { setTheme, setOsTheme, restoreSettingsTheme } = settingsThemeSlice.actions;

export const { selectTheme, selectOsTheme } = settingsThemeSlice.selectors;

export default settingsThemeSlice.reducer;
