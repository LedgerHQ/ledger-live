import {
  selectAgentIntentIdentityRecord,
  type AgentIntentEnvironment,
  type App18Identity,
} from "@domain/entity-agent-intent-identity";
import type { IdentityStoreHost } from "./createIdentityStore";

/**
 * The App-18 identity the agent-intent auth provider signs in with, read at each authentication:
 * undefined until the device step added this instance to the trustchain.
 */
export function selectAgentIntentAuthIdentity(
  state: ReturnType<IdentityStoreHost["getState"]>,
  environment: AgentIntentEnvironment,
): App18Identity | undefined {
  const record = selectAgentIntentIdentityRecord(state, environment);
  if (record?.trustchain == null) return undefined;
  return { memberCredentials: record.memberCredentials, trustchain: record.trustchain };
}

/** Identifies the App-18 identity the provider signs in as: its trustchain and member key. */
export function agentIntentAuthIdentityKey(
  state: ReturnType<IdentityStoreHost["getState"]>,
  environment: AgentIntentEnvironment,
): string | undefined {
  const identity = selectAgentIntentAuthIdentity(state, environment);
  return identity && `${identity.trustchain.rootId}:${identity.memberCredentials.pubkey}`;
}
