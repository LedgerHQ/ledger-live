import {
  SETTINGS_PRIVACY_SAVED_KEYS,
  settingsPrivacyFromSaved,
  settingsPrivacySavedKeys,
  settingsPrivacyToSaved,
} from "./saved";
import { mockSettingsPrivacy } from "./schema.mock";

const consent = { consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: "2.1" };

describe("saved privacy settings", () => {
  it("keeps the saved key names of each app", () => {
    expect(SETTINGS_PRIVACY_SAVED_KEYS.desktop).toEqual({
      analytics: "shareAnalytics",
      personalizedRecommendations: "sharePersonalizedRecommandations",
      bugReports: "crashReporting",
      consent: "analyticsConsentInfo",
    });
    expect(SETTINGS_PRIVACY_SAVED_KEYS.mobile).toEqual({
      analytics: "analyticsEnabled",
      personalizedRecommendations: "personalizedRecommendationsEnabled",
      bugReports: "reportErrorsEnabled",
      consent: "analyticsConsentInfo",
    });
  });

  it("lists the consent date and version of desktop among its saved keys", () => {
    expect(settingsPrivacySavedKeys("desktop")).toEqual([
      "shareAnalytics",
      "sharePersonalizedRecommandations",
      "crashReporting",
      "analyticsConsentInfo",
      "lastAnalyticsConsentDate",
      "privacyPolicyVersion",
    ]);
    expect(settingsPrivacySavedKeys("mobile")).toEqual([
      "analyticsEnabled",
      "personalizedRecommendationsEnabled",
      "reportErrorsEnabled",
      "analyticsConsentInfo",
    ]);
  });

  it("saves the desktop values with the consent date and version beside the consent", () => {
    const state = mockSettingsPrivacy({ analytics: true, bugReports: false, consent });

    expect(settingsPrivacyToSaved(state, "desktop")).toEqual({
      shareAnalytics: true,
      sharePersonalizedRecommandations: false,
      crashReporting: false,
      analyticsConsentInfo: consent,
      lastAnalyticsConsentDate: consent.consentDate,
      privacyPolicyVersion: consent.privacyPolicyVersion,
    });
  });

  it("saves the mobile values without any consent mirror", () => {
    const state = mockSettingsPrivacy({ personalizedRecommendations: true, consent });

    expect(settingsPrivacyToSaved(state, "mobile")).toEqual({
      analyticsEnabled: false,
      personalizedRecommendationsEnabled: true,
      reportErrorsEnabled: true,
      analyticsConsentInfo: consent,
    });
  });

  it.each(["desktop", "mobile"] as const)("restores what it saved on %s", platform => {
    const state = mockSettingsPrivacy({
      analytics: true,
      personalizedRecommendations: true,
      bugReports: false,
      consent,
    });

    expect(settingsPrivacyFromSaved(settingsPrivacyToSaved(state, platform), platform)).toEqual(
      state,
    );
  });

  it("restores a consent saved with a single value", () => {
    expect(
      settingsPrivacyFromSaved({ analyticsConsentInfo: { privacyPolicyVersion: 3 } }, "mobile"),
    ).toEqual({ consent: { privacyPolicyVersion: 3 } });
  });

  it("does not read the keys of the other app", () => {
    expect(settingsPrivacyFromSaved({ analyticsEnabled: true }, "desktop")).toEqual({});
    expect(settingsPrivacyFromSaved({ shareAnalytics: true }, "mobile")).toEqual({});
  });

  it("ignores a value of the wrong type", () => {
    expect(
      settingsPrivacyFromSaved(
        { shareAnalytics: "yes", crashReporting: false, analyticsConsentInfo: { consentDate: 12 } },
        "desktop",
      ),
    ).toEqual({ bugReports: false });
  });

  it("restores nothing from an empty blob", () => {
    expect(settingsPrivacyFromSaved({}, "desktop")).toEqual({});
  });
});
