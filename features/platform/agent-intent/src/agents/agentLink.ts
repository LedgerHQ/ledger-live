import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import {
  AGENT_DESCRIPTION_MAX_LENGTH,
  AGENT_ENROLLMENT_VERSION,
  AGENT_NAME_MAX_LENGTH,
  validateAgentEnrollment,
  type AgentEnrollmentValidation,
  type AgentEnrollmentChannelRequest,
  AGENT_RECOVERY_VERSION,
  validateAgentRecovery,
} from "@ledgerhq/agent-intent-sdk";
import { MEMBER_NAME_MAX_BYTES } from "../internals/constants";

const COMPRESSED_PUBLIC_KEY = /^0[23][0-9a-f]{64}$/i;
// Default-ignorable code points, the blank braille pattern, the half fill space and the null
// notehead render as nothing.
const VISIBLE_CHARACTER =
  /(?![\p{Default_Ignorable_Code_Point}\u2800\u303F\u{1D159}])[\p{L}\p{N}\p{P}\p{S}]/u;
// The BFF stores the description as JSON text, which takes no NUL and no lone surrogate; line
// breaks and tabs are fine.
function isStorableDescription(description: string): boolean {
  return !/\p{Cc}|\p{Surrogate}/u.test(description.replace(/[\n\r\t]/g, ""));
}

/** Why a Ledger device or Ledger Wallet can't keep or show a name as an agent's name. */
export type AgentNameProblem = "too-long" | "malformed" | "control-characters" | "nothing-visible";

/** The link's own name and the name a user confirms pass the same rules. */
export function agentNameProblem(name: string): AgentNameProblem | undefined {
  if (
    name.length > AGENT_NAME_MAX_LENGTH ||
    new TextEncoder().encode(name).length > MEMBER_NAME_MAX_BYTES
  ) {
    return "too-long";
  }
  // The device would store a lone surrogate, such as a name cut inside an emoji, as U+FFFD.
  if (/\p{Surrogate}/u.test(name)) return "malformed";
  // Shown to the user and stored by the device and the BFF: no control characters or line breaks,
  // and at least one letter, digit, punctuation mark or symbol that renders.
  if (/[\p{Cc}\u2028\u2029]/u.test(name)) return "control-characters";
  if (!VISIBLE_CHARACTER.test(name)) return "nothing-visible";
  return undefined;
}

/** A description the user changed passes the rules a link's description does. */
export function isStorableAgentDescription(description: string): boolean {
  return (
    description.trim().length > 0 &&
    description.length <= AGENT_DESCRIPTION_MAX_LENGTH &&
    isStorableDescription(description)
  );
}

const LINK_NAME_PROBLEMS: Record<AgentNameProblem, string> = {
  "too-long": `with more than ${MEMBER_NAME_MAX_BYTES} bytes, which a Ledger device can't take: ask the agent for a shorter name`,
  malformed: "with malformed Unicode: ask the agent for a new link",
  "control-characters":
    "with control characters or line breaks, which Ledger Wallet can't show: ask the agent for a name on one line",
  "nothing-visible": "with nothing visible: ask the agent for a name",
};

/** A signed request with a relay channel: the only kind the completion can be delivered for. */
export type AgentLinkRequest = AgentEnrollmentChannelRequest;

export type AgentLinkValidation =
  | { readonly status: "valid"; readonly request: AgentLinkRequest }
  | {
      readonly status: "invalid";
      readonly reason:
        | Extract<AgentEnrollmentValidation, { status: "invalid" }>["reason"]
        | "channel-required"
        | "environment-mismatch"
        | "unsupported-public-key"
        | "unsupported-name"
        | "unsupported-description";
      readonly message: string;
    };

export function isAgentRecoveryRequest(
  request: AgentLinkRequest,
): request is Extract<AgentLinkRequest, { recovery: true }> {
  return "recovery" in request;
}

/**
 * Validates the query parameters of an enrollment (v2) or recovery (v3) link, as the web app does,
 * and also refuses an uncompressed agent key, which the web app accepts but cannot add, and an
 * agent name the device or the wallet cannot keep or show, which the web app only trims.
 */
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
  // Agent streams take a compressed key only, and the agent checks the key it signed.
  if (!COMPRESSED_PUBLIC_KEY.test(request.publicKey)) {
    return {
      status: "invalid",
      reason: "unsupported-public-key",
      message: `This ${kind} link uses an uncompressed agent key, which Ledger Wallet can't add: ask the agent for a new link`,
    };
  }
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
  const nameProblem = agentNameProblem(request.name);
  if (nameProblem !== undefined) {
    return {
      status: "invalid",
      reason: "unsupported-name",
      message: `This ${kind} link names the agent ${LINK_NAME_PROBLEMS[nameProblem]}`,
    };
  }
  if (!isStorableDescription(request.description)) {
    return {
      status: "invalid",
      reason: "unsupported-description",
      message: `This ${kind} link describes the agent with control characters or malformed Unicode: ask the agent for a new link`,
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
