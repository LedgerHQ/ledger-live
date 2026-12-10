import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { FEATURE_FLAGS_DEFAULTS, FEATURE_FLAGS_INITIAL_STATE } from "@shared/feature-flags";
import { act, renderHook } from "tests/testSetup";
import { INITIAL_STATE } from "~/renderer/reducers/settings";
import { track } from "@shared/analytics";
import {
  ANALYTICS_CONSENT_DIALOG_PAGE,
  useAnalyticsConsentDialogViewModel,
} from "../hooks/useAnalyticsConsentDialogViewModel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const FIXED_NOW = new Date("2024-06-15T12:00:00.000Z");

jest.mock("~/renderer/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: (url: string) => url,
}));

type ViewModel = ReturnType<typeof useAnalyticsConsentDialogViewModel>;
type SettingsState = typeof INITIAL_STATE;
type PrivacyState = typeof settingsPrivacyInitialState;
type SettingsOverrides = Partial<SettingsState> &
  Partial<Omit<PrivacyState, "consent">> & {
    consent?: Partial<PrivacyState["consent"]>;
  };

const analyticsOptInOverrides = {
  ...FEATURE_FLAGS_INITIAL_STATE.overrides,
  analyticsOptIn: {
    ...FEATURE_FLAGS_DEFAULTS.analyticsOptIn,
    ...(FEATURE_FLAGS_INITIAL_STATE.overrides.analyticsOptIn ?? {}),
    enabled: true,
  },
};
const featureFlagsWithAnalyticsOptIn = {
  ...FEATURE_FLAGS_INITIAL_STATE,
  overrides: analyticsOptInOverrides,
  // Mirror slice resolution so hooks reading from `resolved` see the override.
  resolved: { ...FEATURE_FLAGS_DEFAULTS, ...analyticsOptInOverrides },
};

const featureFlagsWithMinorBump = {
  ...featureFlagsWithAnalyticsOptIn,
  overrides: {
    ...analyticsOptInOverrides,
    analyticsOptIn: {
      ...analyticsOptInOverrides.analyticsOptIn,
      params: {
        ...FEATURE_FLAGS_DEFAULTS.analyticsOptIn.params,
        policyVersion: "1.1",
      },
    },
  },
  resolved: {
    ...FEATURE_FLAGS_DEFAULTS,
    ...analyticsOptInOverrides,
    analyticsOptIn: {
      ...analyticsOptInOverrides.analyticsOptIn,
      params: {
        ...FEATURE_FLAGS_DEFAULTS.analyticsOptIn.params,
        policyVersion: "1.1",
      },
    },
  },
};

const defaultSettings: SettingsState = {
  ...INITIAL_STATE,
  hasCompletedOnboarding: true,
};

const defaultPrivacy: PrivacyState = {
  ...settingsPrivacyInitialState,
  analytics: true,
  personalizedRecommendations: true,
  consent: {
    consentDate: null,
    privacyPolicyVersion: 1,
  },
};

const flushEffects = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

const renderViewModel = (
  overrides: SettingsOverrides = {},
  featureFlags = featureFlagsWithAnalyticsOptIn,
) => {
  const { analytics, personalizedRecommendations, bugReports, consent, ...settings } = overrides;
  return renderHook(() => useAnalyticsConsentDialogViewModel(), {
    initialState: {
      featureFlags,
      settings: {
        ...defaultSettings,
        ...settings,
      },
      settingsPrivacy: {
        ...defaultPrivacy,
        ...(analytics !== undefined && { analytics }),
        ...(personalizedRecommendations !== undefined && { personalizedRecommendations }),
        ...(bugReports !== undefined && { bugReports }),
        consent: { ...defaultPrivacy.consent, ...consent },
      },
    },
  });
};

const expectClosed = (viewModel: ViewModel) => {
  expect(viewModel.phase).toBe("closed");
  expect(viewModel.isDialogOpen).toBe(false);
};

const expectConsentReconfirm = (viewModel: ViewModel) => {
  expect(viewModel.phase).toBe("consentReconfirm");
  expect(viewModel.isDialogOpen).toBe(true);
};

const renderReconfirmViewModel = () => renderViewModel();

describe("useAnalyticsConsentDialogViewModel", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["queueMicrotask"] });
    jest.setSystemTime(FIXED_NOW);
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("opens consentReconfirm when renewal is needed, policy is current, and share analytics is on", async () => {
    const { result } = renderReconfirmViewModel();

    await flushEffects();
    expectConsentReconfirm(result.current);
  });

  it("keeps modal closed when consent is up to date", () => {
    const { result } = renderViewModel({
      analytics: false,
      personalizedRecommendations: false,
      consent: {
        consentDate: FIXED_NOW.toISOString(),
        privacyPolicyVersion: 1,
      },
    });

    expectClosed(result.current);
  });

  it("opens consentReconfirm on a major policyVersion bump", async () => {
    const { result } = renderViewModel(
      {
        consent: {
          consentDate: FIXED_NOW.toISOString(),
          privacyPolicyVersion: "1.0",
        },
      },
      {
        ...featureFlagsWithAnalyticsOptIn,
        overrides: {
          ...analyticsOptInOverrides,
          analyticsOptIn: {
            ...analyticsOptInOverrides.analyticsOptIn,
            params: {
              ...FEATURE_FLAGS_DEFAULTS.analyticsOptIn.params,
              policyVersion: "2.0",
            },
          },
        },
        resolved: {
          ...FEATURE_FLAGS_DEFAULTS,
          ...analyticsOptInOverrides,
          analyticsOptIn: {
            ...analyticsOptInOverrides.analyticsOptIn,
            params: {
              ...FEATURE_FLAGS_DEFAULTS.analyticsOptIn.params,
              policyVersion: "2.0",
            },
          },
        },
      },
    );

    await flushEffects();
    expectConsentReconfirm(result.current);
  });

  it("dispatches opt-in and closes modal", async () => {
    const { result, store } = renderReconfirmViewModel();

    await flushEffects();
    expectConsentReconfirm(result.current);

    await act(async () => {
      await result.current.applyOptIn();
    });

    const privacy = store.getState().settingsPrivacy;
    expect(privacy.analytics).toBe(true);
    expect(privacy.personalizedRecommendations).toBe(true);
    expect(privacy.consent.consentDate).not.toBeNull();
    expect(privacy.consent.privacyPolicyVersion).toBe("1.0");
    expectClosed(result.current);
  });

  it("tracks opt-out as mandatory when user was already fully opted out", async () => {
    const { result } = renderViewModel({
      analytics: false,
      personalizedRecommendations: false,
      consent: {
        consentDate: null,
        privacyPolicyVersion: 1,
      },
    });

    await flushEffects();
    expect(result.current.phase).toBe("consentFresh");

    await act(async () => {
      await result.current.applyOptOut();
    });

    expect(jest.mocked(track)).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "analytics_consent_opt_out",
        page: ANALYTICS_CONSENT_DIALOG_PAGE,
        privacyPolicyVersion: "1.0",
      },
      { mandatory: true },
    );
  });

  it("tracks privacy acknowledgement as mandatory and preserves consentDate", async () => {
    const consentDate = FIXED_NOW.toISOString();
    const { result, store } = renderViewModel(
      {
        consent: {
          consentDate,
          privacyPolicyVersion: "1.0",
        },
      },
      featureFlagsWithMinorBump,
    );

    await flushEffects();
    expect(result.current.phase).toBe("privacy");

    await act(async () => {
      await result.current.onPrivacyGotIt();
    });

    expect(jest.mocked(track)).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "analytics_consent_privacy_got_it",
        page: ANALYTICS_CONSENT_DIALOG_PAGE,
        privacyPolicyVersion: "1.1",
      },
      { mandatory: true },
    );
    expect(store.getState().settingsPrivacy.consent.consentDate).toBe(consentDate);
    expect(store.getState().settingsPrivacy.consent.privacyPolicyVersion).toBe("1.1");
  });

  it("tracks preferences confirmation as mandatory", async () => {
    const { result } = renderReconfirmViewModel();

    await flushEffects();
    expectConsentReconfirm(result.current);

    act(() => {
      result.current.onSetPreferences();
    });

    await act(async () => {
      await result.current.applyPreferences();
    });

    expect(jest.mocked(track)).toHaveBeenCalledWith(
      "button_clicked",
      {
        button: "analytics_consent_preferences_confirm",
        page: ANALYTICS_CONSENT_DIALOG_PAGE,
        privacyPolicyVersion: "1.0",
      },
      { mandatory: true },
    );
  });
});
