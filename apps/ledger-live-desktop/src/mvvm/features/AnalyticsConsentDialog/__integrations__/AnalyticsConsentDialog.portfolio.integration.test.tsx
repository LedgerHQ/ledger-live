import {
  settingsPrivacyInitialState,
  type SettingsPrivacyState,
} from "@features/platform-settings-privacy";
import React from "react";
import { Route, Routes } from "react-router";
import { render, screen, waitFor } from "tests/testSetup";
import { FEATURE_FLAGS_DEFAULTS, FEATURE_FLAGS_INITIAL_STATE } from "@shared/feature-flags";
import { trackPage, track } from "@shared/analytics";
import { t } from "~/renderer/i18n/init";
import { INITIAL_STATE } from "~/renderer/reducers/settings";
import { updateIdentify } from "~/renderer/analytics/segment";
import { AnalyticsConsentDialog } from "../index";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  trackPage: jest.fn(),
  track: jest.fn(),
}));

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

type PrivacyOverrides = Partial<Omit<SettingsPrivacyState, "consent">> & {
  consent?: SettingsPrivacyState["consent"];
};

function baseState(overrides: PrivacyOverrides = {}) {
  return {
    settings: {
      ...INITIAL_STATE,
      hasCompletedOnboarding: true,
    },
    settingsPrivacy: {
      ...settingsPrivacyInitialState,
      consent: {
        consentDate: null,
        privacyPolicyVersion: 1,
      },
      ...overrides,
    },
  };
}

function PortfolioRouteWithDialog() {
  return (
    <>
      <div data-testid="portfolio-stub" />
      <AnalyticsConsentDialog />
    </>
  );
}

function TestRouter() {
  return (
    <Routes>
      <Route path="/" element={<PortfolioRouteWithDialog />} />
      <Route path="/settings/display" element={<div data-testid="settings-display-stub" />} />
    </Routes>
  );
}

const ANALYTICS_CONSENT_DIALOG_PAGE = "Analytics consent dialog";
const ANALYTICS_OPT_IN_PROMPT_PAGE = "Analytics opt-in prompt main";
const FRESH_CONSENT_TITLE = t("analyticsConsentModal.fresh.title");
const RECONFIRM_TITLE = t("analyticsConsentModal.reconfirm.title");
const PRIVACY_UPDATE_TITLE = t("analyticsConsentModal.privacy.title");
const ACCEPT_ALL = t("analyticsConsentModal.fresh.ctaAcceptAll");
const REFUSE_ALL = t("analyticsConsentModal.fresh.ctaRefuseAll");
const SET_PREFERENCES = t("analyticsConsentModal.setPreferences");
const CONFIRM = t("analyticsConsentModal.preferences.ctaConfirm");
const CONTINUE = t("analyticsConsentModal.reconfirm.ctaContinue");
const STOP = t("analyticsConsentModal.reconfirm.ctaStop");
const GOT_IT = t("analyticsConsentModal.privacy.ctaGotIt");

function expectTrackedPhase(
  phase: "consentFresh" | "consentReconfirm" | "preferences" | "privacy",
) {
  expect(trackPage).toHaveBeenCalledWith(
    {
      category: "AnalyticsConsentDialog",
      name: "Analytics consent",
      props: { phase, type: "modal" },
    },
    { mandatory: true, refreshSource: false, updateRoutes: true },
  );
  expect(track).toHaveBeenCalledWith(
    ANALYTICS_OPT_IN_PROMPT_PAGE,
    { page: ANALYTICS_OPT_IN_PROMPT_PAGE },
    { mandatory: true },
  );
}

describe("AnalyticsConsentDialog on portfolio route", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("needs fresh consent", () => {
    describe("when analytics and recommendations are disabled", () => {
      it("should opt in when the user accepts", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: false,
              personalizedRecommendations: false,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: FRESH_CONSENT_TITLE });
        expect(title).toBeVisible();
        expect(screen.queryByRole("button", { name: /close/i })).not.toBeInTheDocument();
        expectTrackedPhase("consentFresh");

        await user.click(screen.getByRole("button", { name: ACCEPT_ALL }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_in",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(true);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(true);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should opt out when the user refuses", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: false,
              personalizedRecommendations: false,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: FRESH_CONSENT_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentFresh");

        await user.click(screen.getByRole("button", { name: REFUSE_ALL }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_out",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(false);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(false);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should open preferences when the user chooses Set preferences", async () => {
        const { user } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: false,
              personalizedRecommendations: false,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: FRESH_CONSENT_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentFresh");
        const setPreferencesLink = screen.getByRole("link", { name: SET_PREFERENCES });
        expect(setPreferencesLink).toHaveAttribute("href", "#");

        await user.click(setPreferencesLink);
        expect(track).toHaveBeenCalledWith("button_clicked", {
          button: "analytics_consent_set_preferences",
          page: ANALYTICS_CONSENT_DIALOG_PAGE,
        });

        await waitFor(() => {
          expect(screen.getByRole("heading", { name: SET_PREFERENCES })).toBeVisible();
        });
        expectTrackedPhase("preferences");
        expect(screen.getByRole("button", { name: CONFIRM })).toBeVisible();
      });
    });

    describe("when analytics is disabled and recommendations are enabled", () => {
      it("should opt in when the user accepts", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: false,
              personalizedRecommendations: true,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: FRESH_CONSENT_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentFresh");

        await user.click(screen.getByRole("button", { name: ACCEPT_ALL }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_in",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(true);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(true);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should opt out when the user refuses", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: false,
              personalizedRecommendations: true,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: FRESH_CONSENT_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentFresh");

        await user.click(screen.getByRole("button", { name: REFUSE_ALL }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_out",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(false);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(false);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should open preferences when the user chooses Set preferences", async () => {
        const { user } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: false,
              personalizedRecommendations: true,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: FRESH_CONSENT_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentFresh");
        const setPreferencesLink = screen.getByRole("link", { name: SET_PREFERENCES });
        expect(setPreferencesLink).toHaveAttribute("href", "#");

        await user.click(setPreferencesLink);
        expect(track).toHaveBeenCalledWith("button_clicked", {
          button: "analytics_consent_set_preferences",
          page: ANALYTICS_CONSENT_DIALOG_PAGE,
        });

        await waitFor(() => {
          expect(screen.getByRole("heading", { name: SET_PREFERENCES })).toBeVisible();
        });
        expectTrackedPhase("preferences");
        expect(screen.getByRole("button", { name: CONFIRM })).toBeVisible();
      });
    });
  });

  describe("needs reconfirmation", () => {
    describe("when analytics is enabled and recommendations are disabled", () => {
      it("should keep analytics enabled when the user accepts", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: true,
              personalizedRecommendations: false,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: RECONFIRM_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentReconfirm");

        await user.click(screen.getByRole("button", { name: CONTINUE }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_in",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(true);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(true);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should opt out when the user refuses", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: true,
              personalizedRecommendations: false,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: RECONFIRM_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentReconfirm");

        await user.click(screen.getByRole("button", { name: STOP }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_out",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(false);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(false);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should open preferences when the user chooses Set preferences", async () => {
        const { user } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: true,
              personalizedRecommendations: false,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: RECONFIRM_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentReconfirm");
        const setPreferencesLink = screen.getByRole("link", { name: SET_PREFERENCES });
        expect(setPreferencesLink).toHaveAttribute("href", "#");

        await user.click(setPreferencesLink);
        expect(track).toHaveBeenCalledWith("button_clicked", {
          button: "analytics_consent_set_preferences",
          page: ANALYTICS_CONSENT_DIALOG_PAGE,
        });

        await waitFor(() => {
          expect(screen.getByRole("heading", { name: SET_PREFERENCES })).toBeVisible();
        });
        expectTrackedPhase("preferences");
        expect(screen.getByRole("button", { name: CONFIRM })).toBeVisible();
      });
    });

    describe("when analytics and recommendations are enabled", () => {
      it("should keep analytics enabled when the user accepts", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: true,
              personalizedRecommendations: true,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: RECONFIRM_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentReconfirm");

        await user.click(screen.getByRole("button", { name: CONTINUE }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_in",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(true);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(true);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should opt out when the user refuses", async () => {
        const { user, store } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: true,
              personalizedRecommendations: true,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: RECONFIRM_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentReconfirm");

        await user.click(screen.getByRole("button", { name: STOP }));
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          {
            button: "analytics_consent_opt_out",
            page: ANALYTICS_CONSENT_DIALOG_PAGE,
            privacyPolicyVersion: "1.0",
          },
          { mandatory: true },
        );

        await waitFor(() => {
          expect(title).not.toBeInTheDocument();
        });
        expect(store.getState().settingsPrivacy.analytics).toBe(false);
        expect(store.getState().settingsPrivacy.personalizedRecommendations).toBe(false);
        expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
        expect(updateIdentify).toHaveBeenCalledWith({ force: true });
      });

      it("should open preferences when the user chooses Set preferences", async () => {
        const { user } = render(<TestRouter />, {
          initialRoute: "/",
          initialState: {
            featureFlags: featureFlagsWithAnalyticsOptIn,
            ...baseState({
              analytics: true,
              personalizedRecommendations: true,
            }),
          },
        });

        const title = await screen.findByRole("heading", { name: RECONFIRM_TITLE });
        expect(title).toBeVisible();
        expectTrackedPhase("consentReconfirm");
        const setPreferencesLink = screen.getByRole("link", { name: SET_PREFERENCES });
        expect(setPreferencesLink).toHaveAttribute("href", "#");

        await user.click(setPreferencesLink);
        expect(track).toHaveBeenCalledWith("button_clicked", {
          button: "analytics_consent_set_preferences",
          page: ANALYTICS_CONSENT_DIALOG_PAGE,
        });

        await waitFor(() => {
          expect(screen.getByRole("heading", { name: SET_PREFERENCES })).toBeVisible();
        });
        expectTrackedPhase("preferences");
        expect(screen.getByRole("button", { name: CONFIRM })).toBeVisible();
      });
    });
  });

  describe("needs privacy policy version update", () => {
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

    it("should show the privacy update sheet, persist the policy version, and close after Got it", async () => {
      const consentDate = new Date().toISOString();
      const { user, store } = render(<TestRouter />, {
        initialRoute: "/",
        initialState: {
          featureFlags: featureFlagsWithMinorBump,
          ...baseState({
            analytics: true,
            personalizedRecommendations: true,
            consent: {
              consentDate,
              privacyPolicyVersion: "1.0",
            },
          }),
        },
      });

      const title = await screen.findByRole("heading", { name: PRIVACY_UPDATE_TITLE });
      expect(title).toBeVisible();
      expectTrackedPhase("privacy");

      await user.click(screen.getByRole("button", { name: GOT_IT }));
      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        {
          button: "analytics_consent_privacy_got_it",
          page: ANALYTICS_CONSENT_DIALOG_PAGE,
          privacyPolicyVersion: "1.1",
        },
        { mandatory: true },
      );

      await waitFor(() => {
        expect(title).not.toBeInTheDocument();
      });
      expect(store.getState().settingsPrivacy.consent.consentDate).toBe(consentDate);
      expect(store.getState().settingsPrivacy.consent.privacyPolicyVersion).toBe("1.1");
      expect(store.getState().settings.hasSeenAnalyticsOptInPrompt).toBe(true);
      expect(updateIdentify).toHaveBeenCalledWith({ force: true });
    });
  });
});
