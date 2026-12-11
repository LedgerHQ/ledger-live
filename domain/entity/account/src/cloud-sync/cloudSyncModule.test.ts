import {
  AccountDescriptorSchema,
  serializeAccountDescriptor,
  type AccountDescriptor,
} from "@domain/entity-account-descriptor";
import { describeCloudSyncModuleContract } from "@shared/cloud-sync-module/moduleRequirements";
import { mockAccountEntry } from "../schema.mock";
import { AccountIdSchema } from "../legacy/schema";
import type { AccountEntry } from "../schema";
import { createAccountsSyncModule } from "./cloudSyncModule";
import {
  accountSyncContextOf,
  exportRemoteAccounts,
  importRemoteAccounts,
  seedRemoteAccounts,
} from "./remoteAccounts";
import {
  accountsSyncSchema,
  type AccountsSyncLocalState,
  type LegacyAccountsSyncEntry,
} from "./schema";

const descriptorOf = (index: number, purpose: "account" | "mock" = "account") =>
  AccountDescriptorSchema.parse({
    purpose,
    version: "2",
    type: "address",
    network: "ethereum",
    key: `0x${index.toString(16).padStart(40, "0")}`,
    path: `m/44h/60h/${index}h/0/0`,
  });

const legacyIdOf = (index: number) =>
  AccountIdSchema.parse(`js:2:ethereum:0x${index.toString(16).padStart(40, "0")}:`);

const entry = (index: number, remote = false): AccountEntry =>
  mockAccountEntry({
    descriptor: descriptorOf(index),
    legacyId: remote ? undefined : legacyIdOf(index),
  });

const s = (index: number) => serializeAccountDescriptor(descriptorOf(index));

/** v1 entries of index 99 hold no key, as an Aptos or Canton account. */
const v1 = (index: number, extra?: object): LegacyAccountsSyncEntry => ({
  id: legacyIdOf(index),
  currencyId: "ethereum",
  freshAddress: `0x${index.toString(16).padStart(40, "0")}`,
  seedIdentifier: "",
  derivationMode: "",
  index,
  ...extra,
});

/** v1 entries of index 98 carry a view key in their id, as an Aleo account. */
const migrateLegacyEntry = (legacy: LegacyAccountsSyncEntry) => {
  if (legacy.index === 99) throw new Error("MissingAccountPublicKeyError");
  const descriptor: AccountDescriptor = descriptorOf(legacy.index);
  return legacy.index === 98 ? { descriptor, context: { viewKey: "vk" } } : { descriptor };
};

const sync = createAccountsSyncModule({ migrateLegacyEntry });
const local = (
  entries: AccountEntry[],
  complete = true,
  contexts: AccountsSyncLocalState["contexts"] = {},
): AccountsSyncLocalState => ({ entries, complete, contexts });

describeCloudSyncModuleContract("accounts CloudSyncDataManager contract", sync, {
  emptyLocalState: local([]),
  nonEmptyLocalState: local([entry(1), entry(2)]),
  matchingDistantState: { descriptors: [s(1), s(2)] },
});

describe("schema", () => {
  it("accepts the v1 array and the v2 object", () => {
    expect(accountsSyncSchema.safeParse([v1(1)]).success).toBe(true);
    expect(accountsSyncSchema.safeParse({ descriptors: [s(1)] }).success).toBe(true);
  });

  it("accepts garbage and future entries instead of quarantining the slice", () => {
    const raw = { descriptors: ["account:3:future", 42], unmigrated: [{}] };
    expect(accountsSyncSchema.safeParse(raw).success).toBe(true);
  });
});

describe("diffLocalToDistant", () => {
  it("has nothing to push for an empty wallet and no distant state", () => {
    expect(sync.diffLocalToDistant(local([]), null).hasChanges).toBe(false);
  });

  it("pushes added accounts, remote-only ones included", () => {
    const { hasChanges, nextState } = sync.diffLocalToDistant(local([entry(1), entry(2, true)]), {
      descriptors: [s(1)],
    });
    expect(hasChanges).toBe(true);
    expect(nextState).toEqual({ descriptors: [s(1), s(2)] });
  });

  it("drops an account removed locally", () => {
    const { nextState } = sync.diffLocalToDistant(local([entry(1)]), {
      descriptors: [s(1), s(2)],
    });
    expect(nextState).toEqual({ descriptors: [s(1)] });
  });

  it("removes nothing while a legacy account has no entry", () => {
    const latest = { descriptors: [s(1), s(2)] };
    expect(sync.diffLocalToDistant(local([entry(1)], false), latest).hasChanges).toBe(false);
  });

  it("never pushes a generated account", () => {
    const mock = mockAccountEntry({ descriptor: descriptorOf(3, "mock"), legacyId: undefined });
    expect(sync.diffLocalToDistant(local([mock]), null).hasChanges).toBe(false);
  });

  it("migrates a v1 array on the fly", () => {
    const { hasChanges, nextState } = sync.diffLocalToDistant(local([entry(1), entry(2)]), [
      v1(1),
      v1(2),
    ]);
    expect(hasChanges).toBe(true);
    expect(nextState).toEqual({ descriptors: [s(1), s(2)] });
  });

  it("carries a v1 entry no descriptor can express, with its unknown fields", () => {
    const keyless = v1(99, { extra: "kept" });
    const { nextState } = sync.diffLocalToDistant(local([entry(1)]), [v1(1), keyless]);
    expect(nextState).toEqual({ descriptors: [s(1)], unmigrated: [keyless] });
  });

  it("replaces a carried v1 entry once the instance holds its account", () => {
    const held = mockAccountEntry({ descriptor: descriptorOf(7), legacyId: legacyIdOf(99) });
    const { nextState } = sync.diffLocalToDistant(local([held]), {
      descriptors: [],
      unmigrated: [v1(99)],
    });
    expect(nextState).toEqual({ descriptors: [s(7)] });
  });

  it("replaces a migrated v1 entry by the descriptor of the local account of that id", () => {
    const held = mockAccountEntry({ descriptor: descriptorOf(7), legacyId: legacyIdOf(1) });
    const { nextState } = sync.diffLocalToDistant(local([held], false), [v1(1)]);
    expect(nextState).toEqual({ descriptors: [s(7)] });
  });

  it("keeps entries and fields written by a newer version", () => {
    const latest = { descriptors: [s(1), "account:3:future"], futureField: { any: true } };
    const { nextState } = sync.diffLocalToDistant(local([entry(1), entry(2)]), latest);
    expect(nextState).toEqual({
      descriptors: [s(1), s(2), "account:3:future"],
      futureField: { any: true },
    });
  });

  it("syncs the context of an account, and keeps the one of a remote-only account", () => {
    const { nextState } = sync.diffLocalToDistant(
      local([entry(1), entry(2, true)], true, { [entry(1).accountUUID]: { viewKey: "vk1" } }),
      { descriptors: [s(2)], contexts: { [entry(2).accountUUID]: { viewKey: "vk2" } } },
    );
    expect(nextState).toEqual({
      descriptors: [s(2), s(1)],
      contexts: {
        [entry(2).accountUUID]: { viewKey: "vk2" },
        [entry(1).accountUUID]: { viewKey: "vk1" },
      },
    });
  });

  it("keeps the fields a newer version wrote in a context", () => {
    const uuid = entry(1).accountUUID;
    const latest = { descriptors: [s(1)], contexts: { [uuid]: { viewKey: "old", future: 1 } } };
    const { nextState } = sync.diffLocalToDistant(
      local([entry(1)], true, { [uuid]: { viewKey: "vk1" } }),
      latest,
    );
    expect(nextState).toEqual({
      descriptors: [s(1)],
      contexts: { [uuid]: { viewKey: "vk1", future: 1 } },
    });
  });

  it("migrates the view key a v1 id carries into contexts", () => {
    const { nextState } = sync.diffLocalToDistant(local([entry(98)]), [v1(98)]);
    expect(nextState).toEqual({
      descriptors: [s(98)],
      contexts: { [entry(98).accountUUID]: { viewKey: "vk" } },
    });
  });

  it("drops the context of a removed account", () => {
    const latest = {
      descriptors: [s(1), s(2)],
      contexts: { [entry(2).accountUUID]: { viewKey: "vk2" } },
    };
    expect(sync.diffLocalToDistant(local([entry(1)]), latest).nextState).toEqual({
      descriptors: [s(1)],
    });
  });

  it("is stable on its own output", () => {
    const first = sync.diffLocalToDistant(local([entry(1), entry(2)]), [v1(1)]);
    expect(sync.diffLocalToDistant(local([entry(1), entry(2)]), first.nextState).hasChanges).toBe(
      false,
    );
  });
});

describe("resolveIncrementalUpdate", () => {
  it("ignores the same content in a different object", async () => {
    const result = await sync.resolveIncrementalUpdate(
      local([entry(1)]),
      { descriptors: [s(1)] },
      { descriptors: [s(1)] },
    );
    expect(result).toEqual({ hasChanges: false });
  });

  it("adds an account another instance added, as a remote-only entry", async () => {
    const result = await sync.resolveIncrementalUpdate(
      local([entry(1)]),
      { descriptors: [s(1)] },
      { descriptors: [s(1), s(2)] },
    );
    const { legacyId: _, ...remote } = entry(2, true);
    expect(result).toEqual({ hasChanges: true, update: { added: [remote], removed: [] } });
  });

  it("removes an account another instance removed", async () => {
    const result = await sync.resolveIncrementalUpdate(
      local([entry(1), entry(2, true)]),
      { descriptors: [s(1), s(2)] },
      { descriptors: [s(1)] },
    );
    expect(result).toEqual({
      hasChanges: true,
      update: { added: [], removed: [entry(2).accountUUID] },
    });
  });

  it("reads a raw v1 payload written by an older version", async () => {
    const result = await sync.resolveIncrementalUpdate(local([]), null, [v1(1)]);
    expect(result.hasChanges && result.update.added.map(e => e.accountUUID)).toEqual([
      entry(1).accountUUID,
    ]);
  });

  it("sees no change when another instance migrates the v1 array", async () => {
    const result = await sync.resolveIncrementalUpdate(local([entry(1)]), [v1(1)], {
      descriptors: [s(1)],
    });
    expect(result).toEqual({ hasChanges: false });
  });

  it("keeps the account another instance moved from unmigrated to descriptors", async () => {
    const held = mockAccountEntry({ descriptor: descriptorOf(7), legacyId: legacyIdOf(99) });
    const result = await sync.resolveIncrementalUpdate(
      local([held]),
      { descriptors: [], unmigrated: [v1(99)] },
      { descriptors: [s(7)] },
    );
    expect(result).toEqual({ hasChanges: false });
  });

  it("keeps an account whose v1 entry another instance rewrote under another descriptor", async () => {
    const held = mockAccountEntry({ descriptor: descriptorOf(7), legacyId: legacyIdOf(1) });
    const result = await sync.resolveIncrementalUpdate(local([held]), [v1(1)], {
      descriptors: [s(1)],
    });
    expect(result).toEqual({ hasChanges: false });
  });

  it("never imports a generated account", async () => {
    const mock = serializeAccountDescriptor(descriptorOf(3, "mock"));
    const result = await sync.resolveIncrementalUpdate(local([]), null, { descriptors: [mock] });
    expect(result).toEqual({ hasChanges: false });
  });
});

describe("applyUpdate", () => {
  it("adds and removes entries without mutating the local state", () => {
    const before = Object.freeze(local([entry(1), entry(2)]));
    const { legacyId: _, ...remote } = entry(3, true);
    const after = sync.applyUpdate(before, { added: [remote], removed: [entry(2).accountUUID] });
    expect(after.entries.map(e => e.accountUUID)).toEqual([
      entry(1).accountUUID,
      entry(3).accountUUID,
    ]);
    expect(before.entries).toHaveLength(2);
  });
});

describe("remote accounts persistence", () => {
  it("seeds the accounts an older version failed to import, from its cached v1 slice", () => {
    const { legacyId: _, ...remote2 } = entry(2, true);
    const cached = [v1(1), v1(2), v1(99)];
    const ids = [{ id: legacyIdOf(2), attempts: 1 }, { id: legacyIdOf(99) }, 42];
    expect(seedRemoteAccounts(cached, ids, { migrateLegacyEntry })).toEqual([remote2]);
    expect(seedRemoteAccounts({ descriptors: [s(2)] }, ids, { migrateLegacyEntry })).toEqual([]);
    expect(seedRemoteAccounts(null, ids, { migrateLegacyEntry })).toEqual([]);
  });

  it("reads the context of an account to import it", () => {
    const uuid = entry(98).accountUUID;
    expect(accountSyncContextOf([v1(98)], uuid, { migrateLegacyEntry })).toEqual({ viewKey: "vk" });
    expect(
      accountSyncContextOf({ descriptors: [], contexts: { [uuid]: { viewKey: "x" } } }, uuid, {
        migrateLegacyEntry,
      }),
    ).toEqual({ viewKey: "x" });
  });

  it("round-trips the remote-only accounts, not the legacy-backed or generated ones", () => {
    const mock = mockAccountEntry({ descriptor: descriptorOf(3, "mock"), legacyId: undefined });
    const persisted = exportRemoteAccounts([entry(1), entry(2, true), mock]);
    expect(persisted).toEqual([s(2)]);
    const { legacyId: _, ...remote } = entry(2, true);
    expect(importRemoteAccounts([...persisted, 42, "garbage"])).toEqual([remote]);
  });
});
