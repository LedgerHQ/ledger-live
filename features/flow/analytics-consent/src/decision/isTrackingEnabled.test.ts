import type { AnalyticsConsentInfo } from "@domain/entity-analytics-consent";
import { isTrackingEnabled, type IsTrackingEnabledInput } from "./isTrackingEnabled";

const flagOn = { enabled: true, params: { policyVersion: "2.1" } };
const flagOff = { enabled: false, params: { policyVersion: "2.1" } };

const upToDate: AnalyticsConsentInfo = {
  consentDate: "2026-01-01T00:00:00.000Z",
  privacyPolicyVersion: "2.1",
};
const minorBump: AnalyticsConsentInfo = { ...upToDate, privacyPolicyVersion: "2.0" };
const majorBump: AnalyticsConsentInfo = { ...upToDate, privacyPolicyVersion: "1.0" };
const neverAsked: AnalyticsConsentInfo = { consentDate: null, privacyPolicyVersion: null };

const toggles = [
  { analytics: false, personalizedRecommendations: false, on: false },
  { analytics: true, personalizedRecommendations: false, on: true },
  { analytics: false, personalizedRecommendations: true, on: true },
  { analytics: true, personalizedRecommendations: true, on: true },
];

const consents: ReadonlyArray<
  Readonly<{ name: string; consent: AnalyticsConsentInfo; needsRenewal: boolean }>
> = [
  { name: "up to date", consent: upToDate, needsRenewal: false },
  { name: "a minor policy bump", consent: minorBump, needsRenewal: false },
  { name: "a major policy bump", consent: majorBump, needsRenewal: true },
  { name: "never asked", consent: neverAsked, needsRenewal: true },
];

const input = (overrides: Partial<IsTrackingEnabledInput>): IsTrackingEnabledInput => ({
  analytics: true,
  personalizedRecommendations: false,
  consent: upToDate,
  analyticsOptIn: flagOn,
  ...overrides,
});

describe("isTrackingEnabled", () => {
  describe.each(toggles)(
    "with analytics $analytics and personalized recommendations $personalizedRecommendations",
    ({ analytics, personalizedRecommendations, on }) => {
      it.each([
        ["no flag", undefined],
        ["a null flag", null],
        ["the flag off", flagOff],
      ])("follows the toggles with %s, whatever the consent", (_name, analyticsOptIn) => {
        for (const { consent } of consents) {
          expect(
            isTrackingEnabled({ analytics, personalizedRecommendations, consent, analyticsOptIn }),
          ).toBe(on);
        }
      });

      it.each(consents)("with the flag on and consent $name", ({ consent, needsRenewal }) => {
        expect(
          isTrackingEnabled({
            analytics,
            personalizedRecommendations,
            consent,
            analyticsOptIn: flagOn,
          }),
        ).toBe(needsRenewal ? false : on);
      });
    },
  );

  it("disables the version checks when the flag has no valid policy version", () => {
    const flag = { enabled: true, params: { policyVersion: "oops" } };

    expect(isTrackingEnabled(input({ analyticsOptIn: flag, consent: majorBump }))).toBe(true);
    expect(isTrackingEnabled(input({ analyticsOptIn: flag, consent: neverAsked }))).toBe(false);
  });

  it("is off when both toggles are off even with a valid consent", () => {
    expect(isTrackingEnabled(input({ analytics: false, personalizedRecommendations: false }))).toBe(
      false,
    );
  });
});
