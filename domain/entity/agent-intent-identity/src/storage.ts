import { isPlainObject } from "./internals";
import { AGENT_INTENT_IDENTITY_KEY, selectPersistedAgentIntentIdentity } from "./slice";
import type { AgentIntentIdentityState } from "./types";

export type PersistedAgentIntentIdentity = NonNullable<
  ReturnType<typeof selectPersistedAgentIntentIdentity>
>;

export type AgentIntentIdentityStorage = {
  get(key: string): Promise<unknown>;
  set(key: string, value: PersistedAgentIntentIdentity): Promise<void>;
};

export function readStoredAgentIntentIdentity(
  storage: AgentIntentIdentityStorage,
): Promise<unknown> {
  return storage.get(AGENT_INTENT_IDENTITY_KEY);
}

export async function writeStoredAgentIntentIdentity(
  storage: AgentIntentIdentityStorage,
  persisted: PersistedAgentIntentIdentity | undefined,
): Promise<void> {
  if (persisted === undefined) return;
  await storage.set(AGENT_INTENT_IDENTITY_KEY, persisted);
}

const PERSISTED_REQUEST_TYPE = `${AGENT_INTENT_IDENTITY_KEY}Persistence/read`;

/**
 * For the app's persistence middleware: a request it answers, instead of passing it on, with what
 * it stores, the slice as the actions left it.
 */
export function isPersistedAgentIntentIdentityRequest(action: unknown): boolean {
  return isPlainObject(action) && action.type === PERSISTED_REQUEST_TYPE;
}

/**
 * The slice the app's persistence middleware stores, never a store state Redux DevTools replaced:
 * what an identity write decides from. Throws when no middleware answers.
 */
export function readPersistedAgentIntentIdentityState(
  dispatch: (action: { readonly type: string }) => unknown,
): AgentIntentIdentityState {
  const request = { type: PERSISTED_REQUEST_TYPE };
  const answer = dispatch(request);
  if (answer === request || !isPlainObject(answer)) {
    throw new Error("No Agent Intent identity persistence answered");
  }
  return answer as AgentIntentIdentityState;
}

/** What the app's persistence middleware stores: undefined until it read the identity. */
export function readPersistedAgentIntentIdentity(
  dispatch: (action: { readonly type: string }) => unknown,
): PersistedAgentIntentIdentity | undefined {
  return selectPersistedAgentIntentIdentity({
    [AGENT_INTENT_IDENTITY_KEY]: readPersistedAgentIntentIdentityState(dispatch),
  });
}
