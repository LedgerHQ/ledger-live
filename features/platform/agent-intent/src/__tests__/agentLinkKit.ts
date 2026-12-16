import { secp256k1 } from "@noble/curves/secp256k1.js";
import { bytesToHex, hexToBytes } from "../internals/agentIntentSdk/bytes";
import {
  agentEnrollmentSearch,
  createAgentEnrollmentRequest,
  type AgentEnrollmentChannelBinding,
  type AgentEnrollmentRequestV2,
} from "../internals/agentIntentSdk/enrollment";
import { createSoftwareAgentIdentity } from "../internals/agentIntentSdk/identity";
import {
  agentRecoverySearch,
  createAgentRecoveryRequest,
  type AgentRecoveryChannelRequest,
} from "../internals/agentIntentSdk/recovery";

export const agentIdentity = createSoftwareAgentIdentity("1".repeat(64));
const hostIdentity = createSoftwareAgentIdentity("2".repeat(64));

export const channel: AgentEnrollmentChannelBinding = {
  environment: "production",
  hostPublicKey: hostIdentity.publicKey,
};

const requestFields = {
  name: "Portfolio Bot",
  description: "Proposes portfolio operations.",
  source: "hermes",
  expiresAt: "2099-01-01T00:00:00.000Z",
} as const;

export function enrollmentRequest(): AgentEnrollmentRequestV2 {
  const request = createAgentEnrollmentRequest(agentIdentity, { ...requestFields, channel });
  if (request.version !== "2") throw new Error("Expected an enrollment request with a channel");
  return request;
}

export function recoveryRequest(previousTrustchainId = "root-1"): AgentRecoveryChannelRequest {
  return createAgentRecoveryRequest(agentIdentity, {
    ...requestFields,
    previousTrustchainId,
    channel,
  });
}

export const enrollmentSearch = (withChannel = true) =>
  agentEnrollmentSearch(
    createAgentEnrollmentRequest(agentIdentity, {
      ...requestFields,
      ...(withChannel && { channel }),
    }),
  );

export const recoverySearch = (withChannel = true) =>
  agentRecoverySearch(
    createAgentRecoveryRequest(agentIdentity, {
      ...requestFields,
      previousTrustchainId: "root-1",
      ...(withChannel && { channel }),
    }),
  );

export const namedEnrollmentSearch = (name: string) =>
  agentEnrollmentSearch(
    createAgentEnrollmentRequest(agentIdentity, { ...requestFields, name, channel }),
  );

export const describedEnrollmentSearch = (description: string) =>
  agentEnrollmentSearch(
    createAgentEnrollmentRequest(agentIdentity, { ...requestFields, description, channel }),
  );

export const namedRecoverySearch = (name: string) =>
  agentRecoverySearch(
    createAgentRecoveryRequest(agentIdentity, {
      ...requestFields,
      name,
      previousTrustchainId: "root-1",
      channel,
    }),
  );

const UNCOMPRESSED_SECRET = "3".repeat(64);

/** A link signed with the uncompressed form of the agent key, which no wallet-cli produces. */
export const uncompressedKeyEnrollmentSearch = () =>
  agentEnrollmentSearch(
    createAgentEnrollmentRequest(
      {
        ...createSoftwareAgentIdentity(UNCOMPRESSED_SECRET),
        publicKey: bytesToHex(
          secp256k1.getPublicKey(hexToBytes(UNCOMPRESSED_SECRET, "secret key"), false),
        ),
      },
      { ...requestFields, channel },
    ),
  );
