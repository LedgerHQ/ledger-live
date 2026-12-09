import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AnalyticsConsentInfo } from "@domain/entity-analytics-consent";
import type { SettingsPrivacyState } from "./types";

export const settingsPrivacyInitialState: SettingsPrivacyState = {
  analytics: false,
  personalizedRecommendations: false,
  bugReports: true,
  consent: { consentDate: null, privacyPolicyVersion: null },
};

export const settingsPrivacySlice = createSlice({
  name: "settingsPrivacy",
  initialState: settingsPrivacyInitialState,
  reducers: {
    setAnalytics: (state, action: PayloadAction<boolean>) => {
      state.analytics = action.payload;
    },
    setPersonalizedRecommendations: (state, action: PayloadAction<boolean>) => {
      state.personalizedRecommendations = action.payload;
    },
    setBugReports: (state, action: PayloadAction<boolean>) => {
      state.bugReports = action.payload;
    },
    /** Merges into the consent, and keeps the state when the date and the version do not change. */
    saveConsent: (state, action: PayloadAction<Partial<AnalyticsConsentInfo>>) => {
      const merged = { ...state.consent, ...action.payload };
      if (
        merged.consentDate === state.consent.consentDate &&
        merged.privacyPolicyVersion === state.consent.privacyPolicyVersion
      ) {
        return;
      }
      state.consent = merged;
    },
    restoreSettingsPrivacy: (
      state,
      action: PayloadAction<
        Partial<Omit<SettingsPrivacyState, "consent">> & { consent?: Partial<AnalyticsConsentInfo> }
      >,
    ) => ({
      ...state,
      ...action.payload,
      consent: { ...state.consent, ...action.payload.consent },
    }),
  },
  selectors: {
    selectAnalytics: (state): boolean => state.analytics,
    selectPersonalizedRecommendations: (state): boolean => state.personalizedRecommendations,
    selectBugReports: (state): boolean => state.bugReports,
    selectConsent: (state): AnalyticsConsentInfo => state.consent,
  },
});

export const {
  setAnalytics,
  setPersonalizedRecommendations,
  setBugReports,
  saveConsent,
  restoreSettingsPrivacy,
} = settingsPrivacySlice.actions;

export const {
  selectAnalytics,
  selectPersonalizedRecommendations,
  selectBugReports,
  selectConsent,
} = settingsPrivacySlice.selectors;

export default settingsPrivacySlice.reducer;
