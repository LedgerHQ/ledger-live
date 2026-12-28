import {
  parseConsentDate,
  type AnalyticsConsentInfo,
  type PolicyVersion,
} from "@domain/entity-analytics-consent";
import type { getConsentDateState } from "@features/flow-analytics-consent";
import {
  resolveStoredPolicyInspectorStatus,
  VERDICT_META,
  type QaScenario,
} from "@features/flow-analytics-consent/debug";
import type { QaInspectorField } from "LLM/components/QaInspectorRow";

type InspectorField = QaInspectorField;

type StoredConsentInfo = Readonly<AnalyticsConsentInfo>;

export const BLOCKED_META = {
  "analyticsOptIn flag is off": {
    hint: "Feature flag off. Turn on Feature flag enabled in Inspect.",
    previewHint: "Enable feature flag in Inspect first.",
  },
  "onboarding incomplete": {
    hint: "Onboarding incomplete. Finish onboarding first.",
    previewHint: "Finish onboarding first.",
  },
} as const satisfies Record<string, Readonly<{ hint: string; previewHint: string }>>;

export type BlockedReason = keyof typeof BLOCKED_META;

export function scenarioConfirmMessage(scenario: QaScenario): string {
  return `Applies this preset.\n\n${scenario.summary}\n\nExpected: ${VERDICT_META[scenario.expected].title}.`;
}

export function formatConsentDate(iso: string | null): string | null {
  const date = parseConsentDate(iso);
  if (date === null) return null;
  return date.toLocaleString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatBareValue(value: unknown): string {
  if (value === null || value === undefined) return "null";
  return JSON.stringify(value);
}

export function buildInspectorFields(
  consentInfo: StoredConsentInfo,
  storedVersion: PolicyVersion | null,
  formattedConsentDate: string | null,
  consentDateState: ReturnType<typeof getConsentDateState>,
  currentPolicyVersion: PolicyVersion | null,
  rawPolicyVersion: unknown,
): Readonly<{ storedFields: InspectorField[]; policyVersionField: InspectorField }> {
  let storedPolicyValue: string;
  if (storedVersion) {
    storedPolicyValue = `Version ${storedVersion.major}.${storedVersion.minor}`;
  } else if (consentInfo.privacyPolicyVersion === null) {
    storedPolicyValue = "Missing";
  } else {
    storedPolicyValue = "Invalid";
  }

  const storedPolicyStatus = resolveStoredPolicyInspectorStatus(
    consentInfo.privacyPolicyVersion,
    storedVersion,
    currentPolicyVersion,
  );

  let consentDateValue: string;
  if (formattedConsentDate) {
    consentDateValue = formattedConsentDate;
  } else if (consentDateState === "missing") {
    consentDateValue = "Missing";
  } else {
    consentDateValue = "Invalid";
  }

  let consentDateStatus: InspectorField["status"];
  if (consentDateState === "valid") {
    consentDateStatus = { label: "Valid", tone: "success" };
  } else if (consentDateState === "missing") {
    consentDateStatus = { label: "Missing", tone: "error" };
  } else {
    consentDateStatus = { label: "Invalid", tone: "error" };
  }

  return {
    storedFields: [
      {
        label: "Saved policy version",
        value: storedPolicyValue,
        raw: `privacyPolicyVersion: ${formatBareValue(consentInfo.privacyPolicyVersion)}`,
        status: storedPolicyStatus,
      },
      {
        label: "Consent date",
        value: consentDateValue,
        raw: consentInfo.consentDate
          ? `consentDate: ${formatBareValue(consentInfo.consentDate)}`
          : "consentDate: null",
        status: consentDateStatus,
      },
    ],
    policyVersionField: {
      label: "Remote policy version",
      value: currentPolicyVersion
        ? `Version ${currentPolicyVersion.major}.${currentPolicyVersion.minor}`
        : "Invalid — checks off",
      raw: `policyVersion: ${formatBareValue(rawPolicyVersion)}`,
      status: currentPolicyVersion
        ? { label: "Valid", tone: "success" }
        : { label: "Invalid", tone: "error" },
    },
  };
}
