import type { QaInspectorField } from "LLM/components/QaInspectorRow";
import type {
  QaExpectation,
  QaScenario,
  VERDICT_META,
} from "@features/flow-analytics-consent/debug";

export type TabId = "scenarios" | "inspect";

export type ToggleField = {
  label: string;
  value: boolean;
  note?: string;
  onChange: (v: boolean) => void;
};

export type AnalyticsConsentQaToolViewProps = Readonly<{
  tab: TabId;
  onTabChange: (tab: TabId) => void;
  verdict: QaExpectation;
  headline: string;
  headlineHint: string;
  headlineTone: "warning" | (typeof VERDICT_META)[QaExpectation]["tone"];
  reasonLabel: string;
  trackingEnabled: boolean;
  isPreviewMounted: boolean;
  previewKey: number;
  isEligibleForDrawer: boolean;
  previewHint: string;
  onPreviewDrawer: () => void;
  isAlreadyReset: boolean;
  onResetAll: () => void;
  onApplyScenario: (scenario: QaScenario) => void;
  storedFields: QaInspectorField[];
  policyVersionField: QaInspectorField;
  toggleFields: ToggleField[];
  featureEnabled: boolean;
  onFlagEnabledChange: (enabled: boolean) => void;
}>;
