import { mockAgentIntentIdentityRecord } from "./schema.mock";
import agentIntentIdentity, {
  AGENT_INTENT_IDENTITY_KEY,
  clearAgentIntentIdentityRecord,
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "./slice";
import {
  hasPersistedAgentIntentIdentityChanged,
  readStoredAgentIntentIdentity,
  writeStoredAgentIntentIdentity,
  type AgentIntentIdentityStorage,
} from "./storage";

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

function rootState(...actions: Parameters<typeof agentIntentIdentity>[1][]) {
  return {
    [AGENT_INTENT_IDENTITY_KEY]: actions.reduce(
      agentIntentIdentity,
      agentIntentIdentity(undefined, { type: "init" }),
    ),
  };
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

describe("hasPersistedAgentIntentIdentityChanged", () => {
  it("should see a new record once the slice is hydrated", () => {
    const hydrated = rootState(importAgentIntentIdentity(undefined));
    const withRecord = rootState(
      importAgentIntentIdentity(undefined),
      setAgentIntentIdentityRecord({ environment: "production", record }),
    );

    expect(hasPersistedAgentIntentIdentityChanged(hydrated, withRecord)).toBe(true);
  });

  it("should see no change for the same slice state", () => {
    const state = rootState(importAgentIntentIdentity({ production: record }));

    expect(hasPersistedAgentIntentIdentityChanged(state, { ...state })).toBe(false);
  });

  it("should see no change when the slice changes but not what is persisted", () => {
    const corrupt = rootState(importAgentIntentIdentity(42));
    const cleared = {
      [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentity(
        corrupt[AGENT_INTENT_IDENTITY_KEY],
        clearAgentIntentIdentityRecord("production"),
      ),
    };

    expect(cleared[AGENT_INTENT_IDENTITY_KEY]).not.toBe(corrupt[AGENT_INTENT_IDENTITY_KEY]);
    expect(hasPersistedAgentIntentIdentityChanged(corrupt, cleared)).toBe(false);
  });

  it("should see no change while the slice is not hydrated", () => {
    expect(hasPersistedAgentIntentIdentityChanged(rootState(), rootState())).toBe(false);
  });
});
