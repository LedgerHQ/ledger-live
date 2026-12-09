import { AGENT_INTENT_IDENTITY_KEY, selectPersistedAgentIntentIdentity } from "./slice";

export type PersistedAgentIntentIdentity = NonNullable<
  ReturnType<typeof selectPersistedAgentIntentIdentity>
>;

export type AgentIntentIdentityStorage = {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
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
