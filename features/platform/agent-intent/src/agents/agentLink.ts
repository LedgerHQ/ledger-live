import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import {
  AGENT_ENROLLMENT_VERSION,
  validateAgentEnrollment,
  type AgentEnrollmentValidation,
} from "../internals/agentIntentSdk/enrollment";
import type { AgentEnrollmentChannelRequest } from "../internals/agentIntentSdk/enrollmentChannel";
import {
  AGENT_RECOVERY_VERSION,
  validateAgentRecovery,
} from "../internals/agentIntentSdk/recovery";

/** A signed request with a relay channel: the only kind the completion can be delivered for. */
export type AgentLinkRequest = AgentEnrollmentChannelRequest;

export type AgentLinkValidation =
  | { readonly status: "valid"; readonly request: AgentLinkRequest }
  | {
      readonly status: "invalid";
      readonly reason:
        | Extract<AgentEnrollmentValidation, { status: "invalid" }>["reason"]
        | "channel-required"
        | "environment-mismatch";
      readonly message: string;
    };

export function isAgentRecoveryRequest(
  request: AgentLinkRequest,
): request is Extract<AgentLinkRequest, { recovery: true }> {
  return "recovery" in request;
}

/** Validates the query parameters of an enrollment (v2) or recovery (v3) link, as the web app does. */
export function validateAgentLink(
  search: Record<string, unknown>,
  environment: AgentIntentEnvironment,
  now?: Date,
): AgentLinkValidation {
  if (search.v === AGENT_ENROLLMENT_VERSION) return outdatedCli("enrollment");
  const kind = search.v === AGENT_RECOVERY_VERSION ? "recovery" : "enrollment";
  const validation =
    kind === "recovery" ? validateAgentRecovery(search, now) : validateAgentEnrollment(search, now);
  if (validation.status === "invalid") {
    return { status: "invalid", reason: validation.reason, message: validation.message };
  }

  const { request } = validation;
  const channelRequest = withChannel(request);
  if (channelRequest === undefined) return outdatedCli(kind);
  // The agent waits on the relay of the environment it signed into the link.
  if (channelRequest.channel.environment !== environment) {
    return {
      status: "invalid",
      reason: "environment-mismatch",
      message: `This ${kind} link is for the ${channelRequest.channel.environment} Agent Intent environment, not ${environment}`,
    };
  }
  return { status: "valid", request: channelRequest };
}

function withChannel(
  request: Extract<
    ReturnType<typeof validateAgentEnrollment> | ReturnType<typeof validateAgentRecovery>,
    { status: "valid" }
  >["request"],
): AgentLinkRequest | undefined {
  if ("recovery" in request) {
    const { channel } = request;
    return channel === undefined ? undefined : { ...request, channel };
  }
  return request.version === "2" ? request : undefined;
}

function outdatedCli(kind: "enrollment" | "recovery"): AgentLinkValidation {
  return {
    status: "invalid",
    reason: "channel-required",
    message: `This ${kind} link comes from an outdated agent CLI: update the agent's wallet-cli and start again`,
  };
}
