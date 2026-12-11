import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SettingsNotificationsState } from "./types";

export const settingsNotificationsInitialState: SettingsNotificationsState = {
  areNotificationsAllowed: true,
  announcementsCategory: true,
  largeMoverCategory: true,
  transactionsAlertsCategory: false,
  totalMarketCap: true,
  topGainersLosers: true,
};

export const settingsNotificationsSlice = createSlice({
  name: "settingsNotifications",
  initialState: settingsNotificationsInitialState,
  reducers: {
    setNotifications: (state, action: PayloadAction<Partial<SettingsNotificationsState>>) => ({
      ...state,
      ...action.payload,
    }),
  },
  selectors: {
    selectNotifications: (state): SettingsNotificationsState => state,
  },
});

export const { setNotifications } = settingsNotificationsSlice.actions;

export const { selectNotifications } = settingsNotificationsSlice.selectors;

export default settingsNotificationsSlice.reducer;
