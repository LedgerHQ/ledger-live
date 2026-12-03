import {
  mockApp18Identity,
  mockApp18Trustchain,
} from "@domain/entity-agent-intent-identity/schema.mock";
import {
  IdentityStoreConflictError,
  IdentityStoreCorruptError,
  IdentityStoreInvalidRecordError,
  IdentityStoreLockedError,
} from "../errors";
import {
  buildCredentials,
  createIdentityReduxStore,
  OTHER_PUBKEY,
} from "../__tests__/identityTestKit";
import {
  importAgentIntentIdentity,
  selectPersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import { createIdentityStore } from "./createIdentityStore";

type Store = ReturnType<typeof createIdentityStore>;

function setup(persisted?: unknown, hydrate = true) {
  const reduxStore = createIdentityReduxStore();
  if (hydrate) reduxStore.dispatch(importAgentIntentIdentity(persisted));
  return {
    production: createIdentityStore(reduxStore, "production"),
    staging: createIdentityStore(reduxStore, "staging"),
    persisted: () => selectPersistedAgentIntentIdentity(reduxStore.getState()),
  };
}

describe("createIdentityStore", () => {
  const credentials = buildCredentials();
  const identity = mockApp18Identity();
  const pendingRecord = { memberCredentials: credentials, trustchain: null };
  const completeRecord = { memberCredentials: credentials, trustchain: mockApp18Trustchain() };

  describe("before the persisted value was read", () => {
    it.each([
      ["load", (store: Store) => store.load()],
      ["savePending", (store: Store) => store.savePending(credentials)],
      ["saveComplete", (store: Store) => store.saveComplete(identity)],
      ["clear", (store: Store) => store.clear()],
    ])("should reject %s as locked", async (_name, call) => {
      const { production } = setup(undefined, false);

      await expect(call(production)).rejects.toBeInstanceOf(IdentityStoreLockedError);
    });
  });

  describe("load", () => {
    it("should resolve undefined when nothing is stored", async () => {
      await expect(setup().production.load()).resolves.toBeUndefined();
    });

    it("should read a record without a trustchain as pending", async () => {
      const { production } = setup({ production: pendingRecord });

      await expect(production.load()).resolves.toEqual({
        status: "pending",
        memberCredentials: credentials,
      });
    });

    it("should read a record with a trustchain as an unverified identity", async () => {
      const { production } = setup({ production: completeRecord });

      await expect(production.load()).resolves.toEqual({
        status: "unverified",
        identity: completeRecord,
      });
    });

    it("should reject as corrupt when the persisted record fails the schema", async () => {
      await expect(
        setup({ production: { trustchain: null } }).production.load(),
      ).rejects.toBeInstanceOf(IdentityStoreCorruptError);
    });

    it("should not report the corrupt record of another environment", async () => {
      await expect(setup({ production: "x" }).staging.load()).resolves.toBeUndefined();
    });
  });

  describe("savePending", () => {
    it("should load back the pending credentials it saved", async () => {
      const { production } = setup();

      await production.savePending(credentials);

      await expect(production.load()).resolves.toEqual({
        status: "pending",
        memberCredentials: credentials,
      });
    });

    it.each([
      ["pending credentials", { production: pendingRecord }],
      ["a complete identity", { production: completeRecord }],
      ["an unreadable record", { production: "x" }],
    ])("should refuse to replace %s", async (_label, stored) => {
      const { production, persisted } = setup(stored);

      await expect(
        production.savePending(buildCredentials({ pubkey: OTHER_PUBKEY })),
      ).rejects.toBeInstanceOf(IdentityStoreConflictError);

      expect(persisted()).toEqual(stored);
    });
  });

  describe("a record that would not be readable on the next start", () => {
    it("should refuse to save pending credentials that fail the schema", async () => {
      const { production, persisted } = setup();

      await expect(
        production.savePending(buildCredentials({ pubkey: credentials.pubkey.toUpperCase() })),
      ).rejects.toBeInstanceOf(IdentityStoreInvalidRecordError);

      expect(persisted()).toEqual({});
    });

    it("should refuse to save an identity whose trustchain fails the schema", async () => {
      const { production, persisted } = setup({ production: pendingRecord });

      await expect(
        production.saveComplete({
          ...identity,
          trustchain: { ...identity.trustchain, walletSyncEncryptionKey: "" },
        }),
      ).rejects.toBeInstanceOf(IdentityStoreInvalidRecordError);

      expect(persisted()).toEqual({ production: pendingRecord });
    });
  });

  describe("saveComplete and clear", () => {
    it("should load back the complete identity it saved, over pending credentials", async () => {
      const { production } = setup({ production: pendingRecord });

      await production.saveComplete(identity);

      await expect(production.load()).resolves.toEqual({ status: "unverified", identity });
    });

    it("should save only the credentials and the trustchain", async () => {
      const { production, persisted } = setup();

      const withExtraField = { ...identity, extra: "x" };
      await production.saveComplete(withExtraField);

      expect(persisted()).toEqual({ production: identity });
    });

    it("should forget the record on clear", async () => {
      const { production } = setup({ production: pendingRecord });

      await production.clear();

      await expect(production.load()).resolves.toBeUndefined();
    });

    it("should let a corrupt record be cleared and saved again", async () => {
      const { production } = setup({ production: "x" });

      await production.clear();
      await production.savePending(credentials);

      await expect(production.load()).resolves.toMatchObject({ status: "pending" });
    });

    it("should keep the environments apart", async () => {
      const { production, staging, persisted } = setup();

      await production.savePending(credentials);
      await staging.saveComplete(identity);
      await staging.clear();

      expect(persisted()).toEqual({ production: pendingRecord });
    });
  });
});
