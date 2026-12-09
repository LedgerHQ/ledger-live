import reducer, {
  restoreSettingsPrivacy,
  saveConsent,
  selectAnalytics,
  selectBugReports,
  selectConsent,
  selectPersonalizedRecommendations,
  setAnalytics,
  setBugReports,
  setPersonalizedRecommendations,
  settingsPrivacyInitialState,
} from "./slice";
import { mockSettingsPrivacySliceState } from "./slice.mock";

describe("settingsPrivacy slice", () => {
  it("starts with the legacy defaults of both apps", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      analytics: false,
      personalizedRecommendations: false,
      bugReports: true,
      consent: { consentDate: null, privacyPolicyVersion: null },
    });
  });

  it("changes each toggle on its own", () => {
    let state = reducer(undefined, setAnalytics(true));
    state = reducer(state, setPersonalizedRecommendations(true));
    state = reducer(state, setBugReports(false));

    expect(state).toEqual({
      ...settingsPrivacyInitialState,
      analytics: true,
      personalizedRecommendations: true,
      bugReports: false,
    });
  });

  it("merges a partial consent into the saved one", () => {
    const first = reducer(undefined, saveConsent({ consentDate: "2026-01-01T00:00:00.000Z" }));
    const next = reducer(first, saveConsent({ privacyPolicyVersion: "2.1" }));

    expect(next.consent).toEqual({
      consentDate: "2026-01-01T00:00:00.000Z",
      privacyPolicyVersion: "2.1",
    });
  });

  it("keeps the same state when the consent does not change", () => {
    const first = reducer(
      undefined,
      saveConsent({ consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: 3 }),
    );

    expect(
      reducer(
        first,
        saveConsent({ consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: 3 }),
      ),
    ).toBe(first);
  });

  it("restores saved values and keeps the others", () => {
    const state = reducer(
      undefined,
      restoreSettingsPrivacy({ analytics: true, consent: { privacyPolicyVersion: 4 } }),
    );

    expect(state).toEqual({
      ...settingsPrivacyInitialState,
      analytics: true,
      consent: { consentDate: null, privacyPolicyVersion: 4 },
    });
  });

  it("reads each value through its selector", () => {
    const root = mockSettingsPrivacySliceState({
      analytics: true,
      bugReports: false,
      consent: { consentDate: "2026-01-01T00:00:00.000Z", privacyPolicyVersion: 3 },
    });

    expect(selectAnalytics(root)).toBe(true);
    expect(selectPersonalizedRecommendations(root)).toBe(false);
    expect(selectBugReports(root)).toBe(false);
    expect(selectConsent(root)).toEqual({
      consentDate: "2026-01-01T00:00:00.000Z",
      privacyPolicyVersion: 3,
    });
  });
});
