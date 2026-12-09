import { mockSettingsPrivacy } from "./schema.mock";
import { settingsPrivacySchema } from "./schema";

describe("settingsPrivacySchema", () => {
  it("accepts the privacy settings of a user", () => {
    const settings = mockSettingsPrivacy({
      analytics: true,
      consent: { consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: "2.1" },
    });

    expect(settingsPrivacySchema.parse(settings)).toEqual(settings);
  });

  it.each(Object.keys(settingsPrivacySchema.shape))("rejects a missing %s", field => {
    const settings: Record<string, unknown> = { ...mockSettingsPrivacy() };
    delete settings[field];

    expect(settingsPrivacySchema.safeParse(settings).success).toBe(false);
  });

  it.each(["analytics", "personalizedRecommendations", "bugReports"])(
    "rejects a non-boolean %s",
    field => {
      const settings = { ...mockSettingsPrivacy(), [field]: "yes" };

      expect(settingsPrivacySchema.safeParse(settings).success).toBe(false);
    },
  );
});
