import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { useFeature } from "@features/platform-feature-flags";
import { setOverride } from "@shared/feature-flags";
import { parseStoredPolicyVersion, type PolicyVersion } from "@domain/entity-analytics-consent";
import {
  getConsentDateState,
  resolveAnalyticsConsentPhase,
  useAnalyticsConsentDecision,
} from "@features/flow-analytics-consent";
import {
  mapDecisionToQaExpectation,
  REASON_LABEL,
  resolveBaselinePolicyVersion,
  resolveScenarioConsentDate,
  resolveScenarioVersions,
  SYNTHETIC_BASELINE,
  VERDICT_META,
  type QaScenario,
} from "@features/flow-analytics-consent/debug";
import { useDispatch, useSelector } from "~/context/hooks";
import {
  analyticsConsentInfoSelector,
  analyticsEnabledSelector,
  hasCompletedOnboardingSelector,
  hasSeenAnalyticsOptInPromptSelector,
  personalizedRecommendationsEnabledSelector,
  trackingEnabledSelector,
} from "~/reducers/settings";
import {
  setAnalytics,
  setAnalyticsConsentInfo,
  setHasSeenAnalyticsOptInPrompt,
  setPersonalizedRecommendations,
} from "~/actions/settings";
import {
  BLOCKED_META,
  buildInspectorFields,
  formatConsentDate,
  scenarioConfirmMessage,
  type BlockedReason,
} from "./analyticsConsentQaToolHelpers";
import type {
  AnalyticsConsentQaToolViewProps,
  TabId,
  ToggleField,
} from "./AnalyticsConsentQaToolView.types";

const FLAG_KEY = "analyticsOptIn";

function confirm(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: confirmLabel, onPress: onConfirm },
  ]);
}

export function useAnalyticsConsentQaToolViewModel(): AnalyticsConsentQaToolViewProps {
  const dispatch = useDispatch();
  const feature = useFeature(FLAG_KEY);
  const rawPolicyVersion = feature?.params?.policyVersion;

  const consentInfo = useSelector(analyticsConsentInfoSelector);
  const analyticsEnabled = useSelector(analyticsEnabledSelector);
  const personalizedEnabled = useSelector(personalizedRecommendationsEnabledSelector);
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const hasSeenPrompt = useSelector(hasSeenAnalyticsOptInPromptSelector);
  const trackingEnabled = useSelector(trackingEnabledSelector);
  const hasAnalyticsOptInOverride = useSelector(
    state => state.featureFlags.overrides[FLAG_KEY] !== undefined,
  );

  const { decision, currentPolicyVersion } = useAnalyticsConsentDecision(consentInfo);
  const storedVersion = parseStoredPolicyVersion(consentInfo.privacyPolicyVersion);
  const consentDateState = getConsentDateState(consentInfo.consentDate);

  const [tab, setTab] = useState<TabId>("scenarios");
  // Remote policyVersion without a local override — refreshed on mount and after Reset all.
  const [baselinePolicyVersion, setBaselinePolicyVersion] =
    useState<PolicyVersion>(SYNTHETIC_BASELINE);
  // Remounting the drawer is what re-opens it, since it closes itself by setting its own phase.
  const [previewKey, setPreviewKey] = useState(0);
  // Kept mounted only until the next state change: a mounted drawer re-opens itself on every
  // decision change, which would pop it over the screen each time a scenario is applied.
  const [isPreviewMounted, setPreviewMounted] = useState(false);

  useEffect(() => {
    if (!hasAnalyticsOptInOverride) {
      setBaselinePolicyVersion(resolveBaselinePolicyVersion(feature?.params?.policyVersion));
    }
  }, [hasAnalyticsOptInOverride, feature?.params?.policyVersion]);

  let blockedReason: BlockedReason | null = null;
  if (!feature?.enabled) blockedReason = "analyticsOptIn flag is off";
  else if (!hasCompletedOnboarding) blockedReason = "onboarding incomplete";

  const phase = resolveAnalyticsConsentPhase("closed", decision, analyticsEnabled);
  const isEligibleForDrawer = blockedReason === null && phase !== "closed";
  const verdict = mapDecisionToQaExpectation(decision, analyticsEnabled, blockedReason);
  const verdictMeta = VERDICT_META[verdict];
  const verdictReason = blockedReason ?? decision.reason;

  const blocked = blockedReason !== null ? BLOCKED_META[blockedReason] : null;
  const headline = blocked ? "Blocked — no drawer" : verdictMeta.title;
  const headlineHint = blocked ? blocked.hint : verdictMeta.hint;
  const previewHint = blocked ? blocked.previewHint : verdictMeta.previewHint;

  const isAlreadyReset =
    !hasAnalyticsOptInOverride &&
    consentInfo.consentDate === null &&
    consentInfo.privacyPolicyVersion === null &&
    !analyticsEnabled &&
    !personalizedEnabled &&
    !hasSeenPrompt;

  const dismissPreview = () => setPreviewMounted(false);

  const overrideConfigVersion = (policyVersion: number | string | undefined) => {
    dismissPreview();
    dispatch(
      setOverride({
        key: FLAG_KEY,
        value:
          policyVersion === undefined
            ? undefined
            : {
                ...feature,
                enabled: feature?.enabled ?? true,
                params: { ...feature?.params, policyVersion },
              },
      }),
    );
  };

  const overrideFlagEnabled = (enabled: boolean) => {
    dismissPreview();
    dispatch(
      setOverride({
        key: FLAG_KEY,
        value: {
          ...feature,
          enabled,
          params: feature?.params ?? {},
        },
      }),
    );
  };

  const applyScenario = (scenario: QaScenario) => {
    const { policyVersion, storedVersion } = resolveScenarioVersions(
      scenario,
      baselinePolicyVersion,
    );
    overrideConfigVersion(policyVersion);
    dispatch(
      setAnalyticsConsentInfo({
        consentDate: resolveScenarioConsentDate(scenario.consentDate, new Date()),
        // `undefined` from resolveScenarioVersions means leave the saved version as-is.
        privacyPolicyVersion:
          storedVersion === undefined ? consentInfo.privacyPolicyVersion : storedVersion,
      }),
    );
    dispatch(setAnalytics(scenario.analyticsEnabled));
    dispatch(setPersonalizedRecommendations(scenario.analyticsEnabled));
    dispatch(setHasSeenAnalyticsOptInPrompt(scenario.hasSeenPrompt));
  };

  const resetAll = () => {
    overrideConfigVersion(undefined);
    dispatch(setAnalyticsConsentInfo({ consentDate: null, privacyPolicyVersion: null }));
    dispatch(setAnalytics(false));
    dispatch(setPersonalizedRecommendations(false));
    dispatch(setHasSeenAnalyticsOptInPrompt(false));
  };

  const onPreviewDrawer = () => {
    setPreviewKey(key => key + 1);
    setPreviewMounted(true);
  };

  const formattedConsentDate = formatConsentDate(consentInfo.consentDate);
  const { storedFields, policyVersionField } = buildInspectorFields(
    consentInfo,
    storedVersion,
    formattedConsentDate,
    consentDateState,
    currentPolicyVersion,
    rawPolicyVersion,
  );

  const toggleFields: ToggleField[] = [
    {
      label: "Analytics enabled",
      value: analyticsEnabled,
      onChange: value => {
        dismissPreview();
        dispatch(setAnalytics(value));
      },
    },
    {
      label: "Personalized recommendations",
      value: personalizedEnabled,
      onChange: value => {
        dismissPreview();
        dispatch(setPersonalizedRecommendations(value));
      },
    },
    {
      label: "Has seen consent prompt",
      value: hasSeenPrompt,
      note: hasSeenPrompt ? undefined : "Never answered consent prompt",
      onChange: value => {
        dismissPreview();
        dispatch(setHasSeenAnalyticsOptInPrompt(value));
      },
    },
  ];

  return {
    tab,
    onTabChange: setTab,
    verdict,
    headline,
    headlineHint,
    headlineTone: blockedReason !== null ? "warning" : verdictMeta.tone,
    reasonLabel: REASON_LABEL[verdictReason] ?? verdictReason,
    trackingEnabled,
    isPreviewMounted,
    previewKey,
    isEligibleForDrawer,
    previewHint,
    onPreviewDrawer,
    isAlreadyReset,
    onResetAll: () =>
      confirm(
        "Reset all",
        "Clears saved consent and analytics preferences, and removes the local test override.",
        "Reset",
        resetAll,
      ),
    onApplyScenario: (scenario: QaScenario) =>
      confirm(scenario.name, scenarioConfirmMessage(scenario), "Apply", () =>
        applyScenario(scenario),
      ),
    storedFields,
    policyVersionField,
    toggleFields,
    featureEnabled: Boolean(feature?.enabled),
    onFlagEnabledChange: overrideFlagEnabled,
  };
}
