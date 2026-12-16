import { configureStore } from "@reduxjs/toolkit";
import agentIntentIdentityReducer, {
  AGENT_INTENT_IDENTITY_KEY,
  selectPersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import logger from "~/renderer/logger";
import { getKey, hasBeenDecrypted } from "~/renderer/storage";
import { fetchAgentIntentIdentity } from "./agentIntentIdentity";

jest.mock("~/renderer/storage", () => ({
  getKey: jest.fn(),
  hasBeenDecrypted: jest.fn(),
}));

jest.mock("~/renderer/logger", () => ({ __esModule: true, default: { error: jest.fn() } }));

const records = { production: mockAgentIntentIdentityRecord() };

function setup({ decrypted = true } = {}) {
  jest.mocked(hasBeenDecrypted).mockResolvedValue(decrypted);
  const store = configureStore({
    reducer: { [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentityReducer },
  });
  return {
    store,
    run: () => fetchAgentIntentIdentity()(store.dispatch, store.getState as never, undefined),
  };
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

  it("should leave the slice unread when the unlocked data keeps the identity's ciphertext", async () => {
    mockStored("unreadable-ciphertext");
    const { store, run } = setup();

    await run();

    expect(selectPersistedAgentIntentIdentity(store.getState())).toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith("Agent Intent identity unreadable after the unlock");
  });

  it.each([
    [
      "the identity read",
      () => jest.mocked(getKey).mockRejectedValueOnce(new Error("read failed")),
    ],
    [
      "the decryption check",
      () => jest.mocked(hasBeenDecrypted).mockRejectedValueOnce(new Error("read failed")),
    ],
  ])(
    "should leave the slice unread and resolve when %s fails, so start and unlock go on",
    async (_label, fail) => {
      const { store, run } = setup();
      fail();

      await expect(run()).resolves.toBeUndefined();

      expect(selectPersistedAgentIntentIdentity(store.getState())).toBeUndefined();
      expect(logger.error).toHaveBeenCalledWith(
        "Agent Intent identity read failed",
        expect.any(Error),
      );
    },
  );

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

  it("should not read the key again once the slice is hydrated", async () => {
    mockStored(records);
    const { store, run } = setup();
    await run();
    jest.mocked(getKey).mockClear();

    await run();

    expect(getKey).not.toHaveBeenCalled();
    expect(selectPersistedAgentIntentIdentity(store.getState())).toEqual(records);
  });
});
