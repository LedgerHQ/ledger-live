import { storedPolicyVersionSchema } from "@domain/entity-analytics-consent";
import { z } from "zod";
import type { SettingsPrivacyState } from "./types";

export type SettingsPrivacyPlatform = "desktop" | "mobile";

/** Keys of the saved `settings` blob, unchanged from before the values moved here. */
export const SETTINGS_PRIVACY_SAVED_KEYS = {
  desktop: {
    analytics: "shareAnalytics",
    personalizedRecommendations: "sharePersonalizedRecommandations",
    bugReports: "crashReporting",
    consent: "analyticsConsentInfo",
  },
  mobile: {
    analytics: "analyticsEnabled",
    personalizedRecommendations: "personalizedRecommendationsEnabled",
    bugReports: "reportErrorsEnabled",
    consent: "analyticsConsentInfo",
  },
} as const satisfies Record<SettingsPrivacyPlatform, Record<keyof SettingsPrivacyState, string>>;

/** Desktop also saves the consent date and version under their own keys, for the version before. */
const DESKTOP_CONSENT_MIRROR_KEYS = ["lastAnalyticsConsentDate", "privacyPolicyVersion"] as const;

const savedConsentSchema = z
  .object({
    consentDate: z.string().nullable(),
    privacyPolicyVersion: storedPolicyVersionSchema,
  })
  .partial();

export function settingsPrivacySavedKeys(platform: SettingsPrivacyPlatform): string[] {
  const keys: string[] = Object.values(SETTINGS_PRIVACY_SAVED_KEYS[platform]);
  return platform === "desktop" ? [...keys, ...DESKTOP_CONSENT_MIRROR_KEYS] : keys;
}

export function settingsPrivacyToSaved(
  state: SettingsPrivacyState,
  platform: SettingsPrivacyPlatform,
): Record<string, unknown> {
  const keys = SETTINGS_PRIVACY_SAVED_KEYS[platform];
  return {
    [keys.analytics]: state.analytics,
    [keys.personalizedRecommendations]: state.personalizedRecommendations,
    [keys.bugReports]: state.bugReports,
    [keys.consent]: state.consent,
    ...(platform === "desktop" && {
      lastAnalyticsConsentDate: state.consent.consentDate,
      privacyPolicyVersion: state.consent.privacyPolicyVersion,
    }),
  };
}

type RestoredPrivacy = Partial<Omit<SettingsPrivacyState, "consent">> & {
  consent?: Partial<SettingsPrivacyState["consent"]>;
};

/** Reads the saved keys it knows, and ignores a value of the wrong type. */
export function settingsPrivacyFromSaved(
  saved: Record<string, unknown>,
  platform: SettingsPrivacyPlatform,
): RestoredPrivacy {
  const keys = SETTINGS_PRIVACY_SAVED_KEYS[platform];
  const restored: RestoredPrivacy = {};
  for (const field of ["analytics", "personalizedRecommendations", "bugReports"] as const) {
    const value = saved[keys[field]];
    if (typeof value === "boolean") restored[field] = value;
  }
  const consent = savedConsentSchema.safeParse(saved[keys.consent]);
  if (consent.success) restored.consent = consent.data;
  return restored;
}
