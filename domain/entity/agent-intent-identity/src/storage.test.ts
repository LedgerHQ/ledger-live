import { mockAgentIntentIdentityRecord } from "./schema.mock";
import { AGENT_INTENT_IDENTITY_KEY, agentIntentIdentityInitialState } from "./slice";
import { mockAgentIntentIdentityState } from "./slice.mock";
import {
  isPersistedAgentIntentIdentityRequest,
  readPersistedAgentIntentIdentity,
  readPersistedAgentIntentIdentityState,
  readStoredAgentIntentIdentity,
  writeStoredAgentIntentIdentity,
  type AgentIntentIdentityStorage,
} from "./storage";
import type { AgentIntentIdentityState } from "./types";

function memoryStorage(initial: Record<string, unknown> = {}) {
  const values = new Map(Object.entries(initial));
  const storage: AgentIntentIdentityStorage = {
    get: jest.fn(async (key: string) => values.get(key)),
    set: jest.fn(async (key: string, value: unknown) => {
      values.set(key, value);
    }),
  };
  return storage;
}

const record = mockAgentIntentIdentityRecord();

describe("readStoredAgentIntentIdentity", () => {
  it("should read the value stored under the slice key", async () => {
    const storage = memoryStorage({ [AGENT_INTENT_IDENTITY_KEY]: { production: record } });

    await expect(readStoredAgentIntentIdentity(storage)).resolves.toEqual({ production: record });
  });
});

describe("writeStoredAgentIntentIdentity", () => {
  it("should store the persisted value the app reads back at start", async () => {
    const storage = memoryStorage();

    await writeStoredAgentIntentIdentity(storage, { production: record });

    await expect(readStoredAgentIntentIdentity(storage)).resolves.toEqual({ production: record });
  });

  it("should not write before the slice is hydrated", async () => {
    const storage = memoryStorage({ [AGENT_INTENT_IDENTITY_KEY]: { production: record } });

    await writeStoredAgentIntentIdentity(storage, undefined);

    expect(storage.set).not.toHaveBeenCalled();
  });
});

const answering = (slice: AgentIntentIdentityState) => (action: { readonly type: string }) =>
  isPersistedAgentIntentIdentityRequest(action) ? slice : action;

describe("readPersistedAgentIntentIdentity", () => {
  it("should return the slice the persistence middleware answers with", () => {
    const slice = mockAgentIntentIdentityState({ records: { production: record } });

    expect(readPersistedAgentIntentIdentityState(answering(slice))).toBe(slice);
  });

  it("should return what the persistence middleware stores", () => {
    const slice = mockAgentIntentIdentityState({ records: { production: record } });

    expect(readPersistedAgentIntentIdentity(answering(slice))).toEqual({ production: record });
  });

  it("should return nothing before the persistence middleware read the identity", () => {
    expect(
      readPersistedAgentIntentIdentity(answering(agentIntentIdentityInitialState)),
    ).toBeUndefined();
  });

  it("should throw when no persistence middleware answers", () => {
    expect(() => readPersistedAgentIntentIdentity(action => action)).toThrow(
      "No Agent Intent identity persistence answered",
    );
    expect(() => readPersistedAgentIntentIdentityState(() => undefined)).toThrow(
      "No Agent Intent identity persistence answered",
    );
  });
});
