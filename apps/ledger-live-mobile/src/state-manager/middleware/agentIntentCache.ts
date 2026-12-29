import type { Middleware } from "@reduxjs/toolkit";
import {
  AGENT_INTENT_ENVIRONMENTS,
  AGENT_INTENT_IDENTITY_KEY,
} from "@domain/entity-agent-intent-identity";
import { agentIntentAuthIdentityKey } from "@features/platform-agent-intent";
import { agentIntentApi } from "@shared/api-services";
import type { State } from "~/reducers/types";

const isSameIdentity = (before: State, after: State) =>
  before[AGENT_INTENT_IDENTITY_KEY] === after[AGENT_INTENT_IDENTITY_KEY] ||
  AGENT_INTENT_ENVIRONMENTS.every(
    environment =>
      agentIntentAuthIdentityKey(before, environment) ===
      agentIntentAuthIdentityKey(after, environment),
  );

/** Forgets what the Agent Intent BFF answered for an identity once the wallet uses another one. */
export function createAgentIntentCacheReset(): Middleware<object, State> {
  return ({ dispatch, getState }) =>
    next =>
    action => {
      const before = getState();
      const result = next(action);
      if (!isSameIdentity(before, getState())) dispatch(agentIntentApi.util.resetApiState());
      return result;
    };
}
