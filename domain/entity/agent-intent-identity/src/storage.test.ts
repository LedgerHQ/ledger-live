import { mockAgentIntentIdentityRecord } from "./schema.mock";
import { AGENT_INTENT_IDENTITY_KEY } from "./slice";
import {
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
