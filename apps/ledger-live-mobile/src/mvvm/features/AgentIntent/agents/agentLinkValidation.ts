import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import {
  isAgentRecoveryRequest,
  validateAgentLink,
  type AgentLinkRequest as SignedAgentLinkRequest,
  type AgentLinkValidation as SignedAgentLinkValidation,
} from "@features/platform-agent-intent";
import {
  previewAgentLink,
  type AgentLinkInvalidReason,
  type AgentLinkRequest,
  type AgentLinkValidation,
} from "@features/flow-agent-intent-agents";

type Search = Readonly<Record<string, unknown>>;

const INVALID_REASONS: Record<
  Extract<SignedAgentLinkValidation, { status: "invalid" }>["reason"],
  AgentLinkInvalidReason
> = {
  malformed: "incomplete",
  expired: "expired",
  "invalid-signature": "invalid",
  "unsupported-source": "invalid",
  "channel-required": "outdated",
  "environment-mismatch": "invalid",
  "unsupported-public-key": "unsupportedKey",
  "unsupported-name": "invalid",
};

export function validateEnrollmentLink(
  search: Search,
  environment: AgentIntentEnvironment,
): AgentLinkValidation {
  const preview = previewAgentLink(search);
  if (preview.status === "invalid") return preview;
  const validation = validateAgentLink(search, environment);
  if (validation.status === "valid") return preview;
  return {
    status: "invalid",
    reason: INVALID_REASONS[validation.reason],
    recovery: preview.request.recovery === true,
  };
}

export function signedLinkRequest(
  search: Search,
  environment: AgentIntentEnvironment,
  request: AgentLinkRequest,
): SignedAgentLinkRequest {
  const validation = validateAgentLink(search, environment);
  if (validation.status === "invalid") throw new Error(validation.message);
  const signed = validation.request;
  if (
    signed.signature !== request.signature ||
    isAgentRecoveryRequest(signed) !== !!request.recovery
  ) {
    throw new Error("The enrollment request does not match its link");
  }
  return signed;
}
