import { mockApp18Trustchain, mockMemberCredentials } from "./schema.mock";
import { mockAgentIntentIdentityState } from "./slice.mock";
import reducer, {
  AGENT_INTENT_IDENTITY_KEY,
  agentIntentIdentityInitialState,
  clearAgentIntentIdentityRecord,
  importAgentIntentIdentity,
  selectAgentIntentIdentityRecord,
  selectIsAgentIntentIdentityCorrupt,
  selectIsAgentIntentIdentityHydrated,
  selectPersistedAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "./slice";
import type { AgentIntentIdentityRecord } from "./types";

const complete: AgentIntentIdentityRecord = {
  memberCredentials: mockMemberCredentials(),
  trustchain: mockApp18Trustchain(),
};
const pending: AgentIntentIdentityRecord = {
  memberCredentials: mockMemberCredentials(),
  trustchain: null,
};

const hydrated = (persisted: unknown) =>
  reducer(agentIntentIdentityInitialState, importAgentIntentIdentity(persisted));
const root = (state: ReturnType<typeof hydrated>) => ({ [AGENT_INTENT_IDENTITY_KEY]: state });

describe("agentIntentIdentitySlice", () => {
  it("should be mounted under the key the persistence is keyed on", () => {
    expect(AGENT_INTENT_IDENTITY_KEY).toBe("agentIntentIdentity");
  });

  it("should start unhydrated with nothing stored", () => {
    expect(reducer(undefined, { type: "" })).toEqual({
      isHydrated: false,
      records: {},
      corrupt: {},
      preserved: {},
    });
  });

  describe("importAgentIntentIdentity", () => {
    it("should hydrate with the persisted records", () => {
      expect(hydrated({ production: complete, staging: pending })).toEqual({
        isHydrated: true,
        records: { production: complete, staging: pending },
        corrupt: {},
        preserved: {},
      });
    });

    it("should hydrate with nothing stored when nothing was persisted", () => {
      expect(hydrated(undefined)).toEqual({
        isHydrated: true,
        records: {},
        corrupt: {},
        preserved: {},
      });
    });

    it("should flag a record that fails the schema and keep it as it was", () => {
      const state = hydrated({ production: { trustchain: null }, staging: complete });

      expect(state.records).toEqual({ staging: complete });
      expect(state.corrupt).toEqual({ production: true });
      expect(state.preserved).toEqual({ production: { trustchain: null } });
    });

    it("should stay unhydrated when the payload is the ciphertext of a locked store", () => {
      expect(hydrated("ciphertext")).toEqual(agentIntentIdentityInitialState);
    });

    it("should hydrate with the data that arrives after the locked read", () => {
      const unlocked = reducer(
        hydrated("ciphertext"),
        importAgentIntentIdentity({ production: complete }),
      );

      expect(unlocked.records).toEqual({ production: complete });
    });

    it("should ignore a second import once hydrated", () => {
      const first = hydrated({ production: complete });

      expect(reducer(first, importAgentIntentIdentity({ staging: pending }))).toEqual(first);
    });
  });

  describe("before the persisted value was read", () => {
    it("should ignore a record set, so nothing covers the unread record", () => {
      const state = reducer(
        agentIntentIdentityInitialState,
        setAgentIntentIdentityRecord({ environment: "production", record: complete }),
      );

      expect(state).toEqual(agentIntentIdentityInitialState);
    });

    it("should ignore a clear, even of a record preloaded without an import", () => {
      const preloaded = { ...agentIntentIdentityInitialState, records: { production: complete } };

      expect(reducer(preloaded, clearAgentIntentIdentityRecord("production"))).toEqual(preloaded);
    });
  });

  describe("setAgentIntentIdentityRecord", () => {
    it("should store the record of that environment only", () => {
      const state = reducer(
        hydrated({ staging: pending }),
        setAgentIntentIdentityRecord({ environment: "production", record: complete }),
      );

      expect(state.records).toEqual({ production: complete, staging: pending });
    });

    it("should replace the unreadable entry of that environment only", () => {
      const state = reducer(
        hydrated({ production: "x", staging: "y" }),
        setAgentIntentIdentityRecord({ environment: "production", record: complete }),
      );

      expect(state.corrupt).toEqual({ staging: true });
      expect(state.preserved).toEqual({ staging: "y" });
    });
  });

  describe("clearAgentIntentIdentityRecord", () => {
    it("should remove the record of that environment only", () => {
      const state = reducer(
        hydrated({ production: complete, staging: pending }),
        clearAgentIntentIdentityRecord("production"),
      );

      expect(state.records).toEqual({ staging: pending });
    });

    it("should remove the unreadable entry of that environment only", () => {
      const state = reducer(
        hydrated({ production: "x", staging: "y" }),
        clearAgentIntentIdentityRecord("staging"),
      );

      expect(state.corrupt).toEqual({ production: true });
      expect(state.preserved).toEqual({ production: "x" });
    });

    it("should keep an unknown environment", () => {
      const state = reducer(
        hydrated({ production: complete, devnet: "future" }),
        clearAgentIntentIdentityRecord("production"),
      );

      expect(state.preserved).toEqual({ devnet: "future" });
    });
  });

  describe("selectors", () => {
    it("should tell whether the persisted value was read", () => {
      expect(selectIsAgentIntentIdentityHydrated(root(agentIntentIdentityInitialState))).toBe(
        false,
      );
      expect(selectIsAgentIntentIdentityHydrated(root(mockAgentIntentIdentityState()))).toBe(true);
    });

    it("should select the record of an environment", () => {
      const state = root(mockAgentIntentIdentityState({ records: { production: complete } }));

      expect(selectAgentIntentIdentityRecord(state, "production")).toEqual(complete);
      expect(selectAgentIntentIdentityRecord(state, "staging")).toBeUndefined();
    });

    it("should tell whether the record of an environment is corrupt", () => {
      const state = root(
        mockAgentIntentIdentityState({
          records: { staging: complete },
          corrupt: { production: true },
        }),
      );

      expect(selectIsAgentIntentIdentityCorrupt(state, "production")).toBe(true);
      expect(selectIsAgentIntentIdentityCorrupt(state, "staging")).toBe(false);
    });

    it("should not give a value to persist until the persisted value was read", () => {
      expect(
        selectPersistedAgentIntentIdentity(root(agentIntentIdentityInitialState)),
      ).toBeUndefined();
    });

    it("should give back what was read, unreadable entries included", () => {
      const persisted = { production: complete, staging: "garbage", devnet: { future: true } };

      expect(selectPersistedAgentIntentIdentity(root(hydrated(persisted)))).toEqual(persisted);
    });

    it("should drop an unreadable entry once its environment is cleared", () => {
      const state = reducer(
        hydrated({ production: complete, staging: "garbage" }),
        clearAgentIntentIdentityRecord("staging"),
      );

      expect(selectPersistedAgentIntentIdentity(root(state))).toEqual({ production: complete });
    });
  });
});
