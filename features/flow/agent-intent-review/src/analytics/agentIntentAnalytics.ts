import { track } from "@shared/analytics";
import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import {
  AgentIntentCraftExpiredError,
  AgentIntentCraftMismatchError,
  type AgentIntentSignIntentResult,
  type AgentIntentSignStage,
} from "@features/platform-intent-agent-intent-sign";

export const AGENT_INTENT_PAGE = {
  home: "Home",
  agentDetail: "Agent Detail",
  agentHistory: "Agent History",
  reviewSend: "Intent Review - Send",
  reviewSwap: "Intent Review - Swap",
  approval: "Modal - Device Action - Intent Approval",
} as const;

type IntentKind = "send" | "swap";
type IntentErrorSource = "craft" | "device refused" | "device" | "broadcast";
export type DeviceErrorSource = Extract<IntentErrorSource, "device refused" | "device">;

export type AgentIntentReviewTracking = Readonly<{
  page: typeof AGENT_INTENT_PAGE.reviewSend | typeof AGENT_INTENT_PAGE.reviewSwap;
  properties: Readonly<{ intent: IntentKind; intentStatus: string }>;
}>;

export function getReviewTracking(
  record: AgentIntentRecord,
): AgentIntentReviewTracking | undefined {
  const { type } = record.intent;
  if (type !== "send" && type !== "swap") return undefined;
  return {
    page: type === "send" ? AGENT_INTENT_PAGE.reviewSend : AGENT_INTENT_PAGE.reviewSwap,
    properties: { intent: type, intentStatus: record.status },
  };
}

export function trackReviewClicked({ page, properties }: AgentIntentReviewTracking) {
  void track("button_clicked", { button: "review", intent: properties.intent, page });
}

export function trackIntentRejected({ page, properties }: AgentIntentReviewTracking) {
  void track("intent_rejected", { intent: properties.intent, page });
}

export function trackSignResult(intent: IntentKind, result: AgentIntentSignIntentResult) {
  const page = AGENT_INTENT_PAGE.approval;
  if (result.type === "submitted") {
    void track("intent_signed", { intent, page });
    if (result.outcome === "success") void track("intent_completed", { intent, page });
    if (result.outcome === "failed") trackIntentFailed(intent, "broadcast");
    return;
  }
  trackIntentFailed(intent, errorSourceOf(result));
}

export function trackSignDeviceFailed(intent: IntentKind, errorSource: DeviceErrorSource) {
  trackIntentFailed(intent, errorSource);
}

export function trackSignCancelled(intent: IntentKind) {
  void track("button_clicked", { button: "cancel", intent, page: AGENT_INTENT_PAGE.approval });
}

function trackIntentFailed(intent: IntentKind, errorSource: IntentErrorSource) {
  void track("intent_failed", { intent, errorSource, page: AGENT_INTENT_PAGE.approval });
}

const ERROR_SOURCE_BY_STAGE: Readonly<Record<AgentIntentSignStage, IntentErrorSource>> = {
  craft: "craft",
  sign: "device",
  submit: "broadcast",
};

function errorSourceOf(
  result: Exclude<AgentIntentSignIntentResult, { type: "submitted" }>,
): IntentErrorSource {
  if (result.type === "refused") return "device refused";
  const isCraftError =
    result.error instanceof AgentIntentCraftExpiredError ||
    result.error instanceof AgentIntentCraftMismatchError;
  return isCraftError ? "craft" : ERROR_SOURCE_BY_STAGE[result.stage];
}
