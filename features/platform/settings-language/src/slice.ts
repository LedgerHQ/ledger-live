import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SettingsLanguageState } from "./types";

export const settingsLanguageInitialState: SettingsLanguageState = {
  language: null,
  locale: null,
  region: null,
  languageIsSetByUser: false,
};

export const settingsLanguageSlice = createSlice({
  name: "settingsLanguage",
  initialState: settingsLanguageInitialState,
  reducers: {
    /** The user picked the language. */
    setLanguage: (state, action: PayloadAction<string | null>) => {
      state.language = action.payload;
      state.languageIsSetByUser = true;
    },
    setLocale: (state, action: PayloadAction<string | null>) => {
      state.locale = action.payload;
    },
    restoreSettingsLanguage: (state, action: PayloadAction<Partial<SettingsLanguageState>>) => ({
      ...state,
      ...action.payload,
    }),
  },
  selectors: {
    selectLanguage: (state): string | null => state.language,
    selectLocale: (state): string | null => state.locale,
    selectRegion: (state): string | null => state.region,
    selectLanguageIsSetByUser: (state): boolean => state.languageIsSetByUser,
  },
});

export const { setLanguage, setLocale, restoreSettingsLanguage } = settingsLanguageSlice.actions;

export const { selectLanguage, selectLocale, selectRegion, selectLanguageIsSetByUser } =
  settingsLanguageSlice.selectors;

export default settingsLanguageSlice.reducer;
