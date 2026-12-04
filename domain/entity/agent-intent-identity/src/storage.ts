import { AGENT_INTENT_IDENTITY_KEY, selectPersistedAgentIntentIdentity } from "./slice";

type RootState = Parameters<typeof selectPersistedAgentIntentIdentity>[0];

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

export function hasPersistedAgentIntentIdentityChanged(
  before: RootState,
  after: RootState,
): boolean {
  return selectPersistedAgentIntentIdentity(before) !== selectPersistedAgentIntentIdentity(after);
}
