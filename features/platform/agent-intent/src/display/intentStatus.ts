import type { AgentIntentRecordStatus, AgentIntentStatus } from "@domain/entity-agent-intent";

export type IntentStatusAppearance = "success" | "error" | "warning" | "gray";

const INTENT_STATUS_APPEARANCE: Record<AgentIntentStatus, IntentStatusAppearance> = {
  created: "warning",
  crafted: "warning",
  signed: "gray",
  broadcast: "gray",
  success: "success",
  failed: "error",
  rejected: "error",
  expired: "warning",
  cancelled: "gray",
};

export function isKnownIntentStatus(status: AgentIntentRecordStatus): status is AgentIntentStatus {
  return Object.prototype.hasOwnProperty.call(INTENT_STATUS_APPEARANCE, status);
}

export function intentStatusAppearance(status: AgentIntentRecordStatus): IntentStatusAppearance {
  return isKnownIntentStatus(status) ? INTENT_STATUS_APPEARANCE[status] : "gray";
}
