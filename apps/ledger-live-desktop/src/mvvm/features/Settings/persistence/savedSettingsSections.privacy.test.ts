import settingsPrivacy, {
  saveConsent,
  setAnalytics,
  setBugReports,
  setPersonalizedRecommendations,
  settingsPrivacyInitialState,
} from "@features/platform-settings-privacy";
import { savedSectionsState } from "./savedSectionsState";
import { composeSavedSettings, splitSavedSettings } from "./savedSettingsSections";

const stateOf = (privacy = settingsPrivacyInitialState) =>
  savedSectionsState({ settingsPrivacy: privacy });

const restore = (saved: Record<string, unknown>) =>
  splitSavedSettings(saved).sectionActions.reduce(settingsPrivacy, settingsPrivacyInitialState);

describe("privacy section of the saved settings", () => {
  it("saves the privacy values next to the legacy settings under their legacy keys", () => {
    const privacy = [
      setAnalytics(true),
      setPersonalizedRecommendations(true),
      setBugReports(false),
      saveConsent({ consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: "2.1" }),
    ].reduce(settingsPrivacy, settingsPrivacyInitialState);

    const saved = composeSavedSettings(stateOf(privacy));

    expect(saved).toMatchObject({
      theme: "dark",
      shareAnalytics: true,
      sharePersonalizedRecommandations: true,
      crashReporting: false,
      analyticsConsentInfo: {
        consentDate: "2026-01-01T00:00:00.000Z",
        privacyPolicyVersion: "2.1",
      },
    });
    expect(saved).toMatchObject({
      lastAnalyticsConsentDate: "2026-01-01T00:00:00.000Z",
      privacyPolicyVersion: "2.1",
    });
  });

  it("keeps the saved choices after an update", () => {
    const saved = {
      theme: "dark",
      shareAnalytics: true,
      sharePersonalizedRecommandations: true,
      crashReporting: false,
      analyticsConsentInfo: { consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: 3 },
    };

    expect(splitSavedSettings(saved).legacy).toEqual({ theme: "dark" });
    expect(restore(saved)).toEqual({
      analytics: true,
      personalizedRecommendations: true,
      bugReports: false,
      consent: { consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: 3 },
    });
  });

  it("keeps the defaults for a user who never chose", () => {
    expect(restore({ theme: "dark" })).toEqual(settingsPrivacyInitialState);
    expect(restore({ theme: "dark" })).toMatchObject({ bugReports: true, analytics: false });
  });

  it("ignores a saved value of the wrong type", () => {
    expect(
      restore({ shareAnalytics: "yes", crashReporting: false, analyticsConsentInfo: "granted" }),
    ).toEqual({
      ...settingsPrivacyInitialState,
      bugReports: false,
    });
  });
});
