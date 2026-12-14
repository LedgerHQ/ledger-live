import { settingsPrivacySchema } from "./schema";
import type { SettingsPrivacyState } from "./types";

export function mockSettingsPrivacy(overrides: Partial<SettingsPrivacyState> = {}) {
  return settingsPrivacySchema.parse({
    analytics: false,
    personalizedRecommendations: false,
    bugReports: true,
    consent: { consentDate: null, privacyPolicyVersion: null },
    ...overrides,
  });
}
