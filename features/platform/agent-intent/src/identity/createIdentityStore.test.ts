import {
  mockApp18Identity,
  mockApp18Trustchain,
} from "@domain/entity-agent-intent-identity/schema.mock";
import {
  App18IdentityStaleError,
  IdentityStoreConflictError,
  IdentityStoreCorruptError,
  IdentityStoreInvalidRecordError,
  IdentityStoreLockedError,
  IdentityStoreWriteError,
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
      ["clear", (store: Store) => store.clear(credentials)],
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
      const { production, persisted } = setup({
        production: { memberCredentials: identity.memberCredentials, trustchain: null },
      });

      const withExtraField = { ...identity, extra: "x" };
      await production.saveComplete(withExtraField);

      expect(persisted()).toEqual({ production: identity });
    });

    it("should forget the record on clear", async () => {
      const { production } = setup({ production: pendingRecord });

      await production.clear(credentials);

      await expect(production.load()).resolves.toBeUndefined();
    });

    it("should let a corrupt record be cleared and saved again", async () => {
      const { production } = setup({ production: "x" });

      await production.clear("corrupt");
      await production.savePending(credentials);

      await expect(production.load()).resolves.toMatchObject({ status: "pending" });
    });

    it("should keep the environments apart", async () => {
      const { production, staging, persisted } = setup();

      await production.savePending(credentials);
      await staging.savePending(identity.memberCredentials);
      await staging.saveComplete(identity);
      await staging.clear(identity.memberCredentials);

      expect(persisted()).toEqual({ production: pendingRecord });
    });
  });

  describe("saveComplete of credentials no longer stored", () => {
    const other = buildCredentials({ pubkey: OTHER_PUBKEY });

    it.each([
      ["cleared", {}],
      ["replaced", { production: { memberCredentials: other, trustchain: null } }],
      ["unreadable", { production: "x" }],
    ])("should not write over a record %s since it was read", async (_label, stored) => {
      const { production, persisted } = setup(stored);

      await expect(production.saveComplete(identity)).rejects.toBeInstanceOf(
        App18IdentityStaleError,
      );

      expect(persisted()).toEqual(stored);
    });
  });

  describe("clear of a record replaced since it was read", () => {
    const other = buildCredentials({ pubkey: OTHER_PUBKEY });

    it.each([
      ["pending credentials", { production: { memberCredentials: other, trustchain: null } }],
      ["a complete identity", { production: { ...completeRecord, memberCredentials: other } }],
      ["an unreadable record", { production: "x" }],
      ["nothing", {}],
    ])("should keep %s that replaced the credentials it read", async (_label, stored) => {
      const { production, persisted } = setup(stored);

      await expect(production.clear(credentials)).rejects.toBeInstanceOf(App18IdentityStaleError);

      expect(persisted()).toEqual(stored);
    });

    it("should keep a readable record that replaced the unreadable one it read", async () => {
      const { production, persisted } = setup({ production: pendingRecord });

      await expect(production.clear("corrupt")).rejects.toBeInstanceOf(App18IdentityStaleError);

      expect(persisted()).toEqual({ production: pendingRecord });
    });

    it("should clear the same member's record whatever the case of its key", async () => {
      const { production } = setup({ production: pendingRecord });

      await production.clear({ ...credentials, pubkey: credentials.pubkey.toUpperCase() });

      await expect(production.load()).resolves.toBeUndefined();
    });
  });

  describe("a write the app refused", () => {
    function refusingWrites() {
      const reduxStore = createIdentityReduxStore();
      reduxStore.dispatch(importAgentIntentIdentity({ production: completeRecord }));
      // Like a persistence middleware that refuses the action after a failed write.
      const host = { getState: reduxStore.getState, dispatch: () => undefined };
      return createIdentityStore(host, "production");
    }

    it("should reject pending credentials the store did not keep", async () => {
      const reduxStore = createIdentityReduxStore();
      reduxStore.dispatch(importAgentIntentIdentity(undefined));
      const store = createIdentityStore(
        { getState: reduxStore.getState, dispatch: () => undefined },
        "production",
      );

      await expect(store.savePending(credentials)).rejects.toBeInstanceOf(IdentityStoreWriteError);
    });

    it("should reject a complete identity the store did not keep", async () => {
      const store = refusingWrites();
      const trustchain = { ...mockApp18Trustchain(), rootId: "another-root" };

      await expect(
        store.saveComplete({ memberCredentials: credentials, trustchain }),
      ).rejects.toBeInstanceOf(IdentityStoreWriteError);
    });

    it("should reject a clear of a corrupt record the store did not apply", async () => {
      const reduxStore = createIdentityReduxStore();
      reduxStore.dispatch(importAgentIntentIdentity({ production: "garbage" }));
      const store = createIdentityStore(
        { getState: reduxStore.getState, dispatch: () => undefined },
        "production",
      );

      await expect(store.clear("corrupt")).rejects.toBeInstanceOf(IdentityStoreWriteError);
    });

    it("should reject a clear the store did not apply", async () => {
      const store = refusingWrites();

      await expect(store.clear(credentials)).rejects.toBeInstanceOf(IdentityStoreWriteError);
    });
  });
});
