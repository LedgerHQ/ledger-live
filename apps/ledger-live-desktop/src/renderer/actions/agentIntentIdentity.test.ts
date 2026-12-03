import { configureStore } from "@reduxjs/toolkit";
import agentIntentIdentityReducer, {
  AGENT_INTENT_IDENTITY_KEY,
  selectPersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { getKey, hasBeenDecrypted } from "~/renderer/storage";
import { fetchAgentIntentIdentity } from "./agentIntentIdentity";

jest.mock("~/renderer/storage", () => ({
  getKey: jest.fn(),
  hasBeenDecrypted: jest.fn(),
}));

const records = { production: mockAgentIntentIdentityRecord() };

function setup({ decrypted = true } = {}) {
  jest.mocked(hasBeenDecrypted).mockResolvedValue(decrypted);
  const store = configureStore({
    reducer: { [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentityReducer },
  });
  return { store, run: () => fetchAgentIntentIdentity()(store.dispatch, jest.fn(), undefined) };
}

function mockStored(value: unknown) {
  jest.mocked(getKey).mockResolvedValueOnce(value as never);
}

describe("fetchAgentIntentIdentity", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should read the app.json key of the identity", async () => {
    mockStored(records);

    await setup().run();

    expect(getKey).toHaveBeenCalledTimes(1);
    expect(getKey).toHaveBeenCalledWith("app", "agentIntentIdentity");
  });

  it("should hydrate the slice with the persisted records", async () => {
    mockStored(records);
    const { store, run } = setup();

    await run();

    expect(selectPersistedAgentIntentIdentity(store.getState())).toEqual(records);
  });

  it("should hydrate the slice with no records when nothing is stored", async () => {
    mockStored(undefined);
    const { store, run } = setup();

    await run();

    expect(selectPersistedAgentIntentIdentity(store.getState())).toEqual({});
  });

  it("should not read the key while app.json is encrypted, so no write reaches main before it holds the key", async () => {
    const { store, run } = setup({ decrypted: false });

    await run();

    expect(getKey).not.toHaveBeenCalled();
    expect(selectPersistedAgentIntentIdentity(store.getState())).toBeUndefined();
  });
});
