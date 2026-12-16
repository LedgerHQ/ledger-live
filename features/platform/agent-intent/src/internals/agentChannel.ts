import { serializeAgentEnrollmentCompletion } from "./agentIntentSdk/completion";
import {
  createAgentEnrollmentChannelCandidate,
  type AgentEnrollmentChannelCandidate,
  type EnrollmentChannelWebSocketFactory,
} from "./agentIntentSdk/enrollmentChannel";
import { serializeAgentRecoveryCompletion } from "./agentIntentSdk/recovery";
import type { App16AccountAccess } from "../agents/agentAccess";
import { AgentIntentError, AgentRelayError } from "../errors";
import { isAgentRecoveryRequest, type AgentLinkRequest } from "../agents/agentLink";

export type AgentEnrollmentChannel = Pick<
  AgentEnrollmentChannelCandidate,
  "connect" | "deliver" | "reject" | "close"
>;

export function openAgentChannel(
  request: AgentLinkRequest,
  relayBaseUrl: string,
  webSocketFactory?: EnrollmentChannelWebSocketFactory,
): AgentEnrollmentChannel {
  return createAgentEnrollmentChannelCandidate({
    request,
    relayBaseUrl,
    ...(webSocketFactory && { webSocketFactory }),
  });
}

/** Runs a relay call, giving the app this package's error type for what the relay throws. */
export async function throughRelay<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    throw error instanceof AgentIntentError ? error : new AgentRelayError(error);
  }
}

export function agentCompletionPayload(
  request: AgentLinkRequest,
  trustchainId: string,
  accountAccess?: App16AccountAccess,
): string {
  if (isAgentRecoveryRequest(request)) {
    return serializeAgentRecoveryCompletion({
      agentPubkey: request.publicKey,
      previousTrustchainId: request.previousTrustchainId,
      requestSignature: request.signature,
      trustchainId,
    });
  }
  return serializeAgentEnrollmentCompletion({
    agentPubkey: request.publicKey,
    trustchainId,
    ...(accountAccess && { accountAccess }),
  });
}
