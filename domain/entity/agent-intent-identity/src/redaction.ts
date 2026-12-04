import type { UnknownAction } from "@reduxjs/toolkit";
import { isPlainObject } from "./internals";
import { AGENT_INTENT_IDENTITY_KEY } from "./slice";

const REDACTED = "[redacted]";

type AgentIntentIdentityAction = UnknownAction & {
  type: `${typeof AGENT_INTENT_IDENTITY_KEY}/${string}`;
};

export function isAgentIntentIdentityAction(action: unknown): action is AgentIntentIdentityAction {
  return (
    isPlainObject(action) &&
    typeof action.type === "string" &&
    action.type.startsWith(`${AGENT_INTENT_IDENTITY_KEY}/`)
  );
}

/**
 * For debug tools that show actions: the identity actions carry the member private key, and so
 * does an action whose payload is a copy of the root state (a store replace).
 */
export function redactAgentIntentIdentityAction<A>(action: A): A {
  if (!isPlainObject(action) || !("payload" in action)) return action;
  if (isAgentIntentIdentityAction(action)) return { ...action, payload: REDACTED } as A;
  if (!isPlainObject(action.payload) || !(AGENT_INTENT_IDENTITY_KEY in action.payload)) {
    return action;
  }
  return { ...action, payload: redactAgentIntentIdentityState(action.payload) } as A;
}

/** For debug tools that show the state: the identity holds the member private key. */
export function redactAgentIntentIdentityState<S>(state: S): S {
  if (!isPlainObject(state) || !(AGENT_INTENT_IDENTITY_KEY in state)) return state;
  return { ...state, [AGENT_INTENT_IDENTITY_KEY]: REDACTED } as S;
}

/** For a JSON dump of the app storage, keyed like the root state. */
export function redactAgentIntentIdentityJson(json: string): string {
  return JSON.stringify(redactAgentIntentIdentityState(JSON.parse(json)));
}
