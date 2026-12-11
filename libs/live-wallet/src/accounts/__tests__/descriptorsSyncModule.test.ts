import timemachine from "timemachine";
import { of, throwError } from "rxjs";
import type { Account } from "@ledgerhq/types-live";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  AccountDescriptorSchema,
  serializeAccountDescriptor,
  type AccountDescriptor,
} from "@domain/entity-account-descriptor";
import { describeCloudSyncModuleContract } from "@shared/cloud-sync-module/moduleRequirements";
import { bindDescriptorsCtx, type AccountsSyncContext } from "../descriptorsSyncModule";
import { accountsDistantStateSchema, type AccountIdentity } from "../distantState";
import type { AccountDescriptor as LegacyAccountEntry, NonImportedAccountInfo } from "../schema";

timemachine.config({ dateString: "February 22, 2021 13:12:59" });

const account1 = genAccount("descriptors-1");
const account2 = genAccount("descriptors-2");
const account3 = genAccount("descriptors-3");
const failing = genAccount("descriptors-failing");
/** stands for a Canton or Aptos v1 entry: no public key to compute a descriptor from */
const inexpressible = genAccount("descriptors-inexpressible");
const inexpressibleOnce = { ...inexpressible, xpub: "now-expressible" };

const known = new Map<string, Account>([account1, account2, account3, failing].map(a => [a.id, a]));
known.set(inexpressible.id, inexpressibleOnce);

function toDescriptor({ id, index, xpub }: AccountIdentity): AccountDescriptor {
  if (id === inexpressible.id && xpub !== "now-expressible") {
    throw new Error("MissingAccountPublicKeyError");
  }
  return AccountDescriptorSchema.parse({
    purpose: "account",
    version: "2",
    type: "address",
    network: "ethereum",
    key: id,
    path: `m/44h/60h/${index}h/0/0`,
  });
}

const serialized = (a: Account) => serializeAccountDescriptor(toDescriptor(a));

const legacyEntry = (a: Account): LegacyAccountEntry => ({
  id: a.id,
  currencyId: a.currency.id,
  freshAddress: a.freshAddress,
  seedIdentifier: a.seedIdentifier,
  derivationMode: a.derivationMode,
  index: a.index,
});

const placeholders = jest.fn((descriptor: AccountDescriptor) => {
  const account = known.get(descriptor.key);
  if (!account) throw new Error("unknown descriptor");
  return Promise.resolve({ ...account, operations: [], lastSyncDate: new Date(0) });
});

const ctx = {
  getAccountBridge: () => ({
    sync: (initial: Account) =>
      initial.id === failing.id
        ? throwError(() => new Error("simulate sync failure"))
        : of((acc: Account) => acc),
  }),
  bridgeCache: {
    hydrateCurrency: () => Promise.resolve(null),
    prepareCurrency: () => Promise.resolve(null),
  },
  toDescriptor,
  toPlaceholderAccount: placeholders,
} as unknown as AccountsSyncContext;

const syncModule = bindDescriptorsCtx(ctx);
const local = (list: Account[], nonImportedAccountInfos: NonImportedAccountInfo[] = []) => ({
  list,
  nonImportedAccountInfos,
});

beforeEach(() => placeholders.mockClear());

describeCloudSyncModuleContract("accounts descriptors CloudSyncDataManager contract", syncModule, {
  emptyLocalState: local([]),
  nonEmptyLocalState: local([account1, account2]),
  matchingDistantState: { descriptors: [serialized(account1), serialized(account2)] },
});

describe("schema", () => {
  it("accepts the v1 array and the v2 object", () => {
    expect(accountsDistantStateSchema.safeParse([legacyEntry(account1)]).success).toBe(true);
    expect(
      accountsDistantStateSchema.safeParse({ descriptors: [serialized(account1)] }).success,
    ).toBe(true);
  });

  it("tolerates garbage and future entries instead of quarantining the slice", () => {
    const raw = { descriptors: ["account:3:future", 42, serialized(account1)], unmigrated: [{}] };
    expect(accountsDistantStateSchema.safeParse(raw).success).toBe(true);
  });
});

describe("diffLocalToDistant", () => {
  it("has nothing to push for an empty wallet and no distant state", () => {
    expect(syncModule.diffLocalToDistant(local([]), null).hasChanges).toBe(false);
  });

  it("pushes added accounts as descriptor strings", () => {
    const { hasChanges, nextState } = syncModule.diffLocalToDistant(local([account1, account2]), {
      descriptors: [serialized(account1)],
    });
    expect(hasChanges).toBe(true);
    expect(nextState).toEqual({ descriptors: [serialized(account1), serialized(account2)] });
  });

  it("drops removed accounts", () => {
    const { nextState } = syncModule.diffLocalToDistant(local([account1]), {
      descriptors: [serialized(account1), serialized(account2)],
    });
    expect(nextState).toEqual({ descriptors: [serialized(account1)] });
  });

  it("keeps a distant account that is still waiting to be imported", () => {
    const pending = { id: serialized(account2), attempts: 1, attemptsLastTimestamp: 0 };
    const latest = { descriptors: [serialized(account1), serialized(account2)] };
    expect(syncModule.diffLocalToDistant(local([account1], [pending]), latest).hasChanges).toBe(
      false,
    );
  });

  it("migrates a v1 array on the fly", () => {
    const { hasChanges, nextState } = syncModule.diffLocalToDistant(local([account1, account2]), [
      legacyEntry(account1),
      legacyEntry(account2),
    ]);
    expect(hasChanges).toBe(true);
    expect(nextState).toEqual({ descriptors: [serialized(account1), serialized(account2)] });
  });

  it("migrates a v1 entry still waiting to be imported under its legacy id", () => {
    const pending = { id: account2.id, attempts: 1, attemptsLastTimestamp: 0 };
    const { nextState } = syncModule.diffLocalToDistant(local([account1], [pending]), [
      legacyEntry(account1),
      legacyEntry(account2),
    ]);
    expect(nextState).toEqual({ descriptors: [serialized(account1), serialized(account2)] });
  });

  it("carries a v1 entry no descriptor can express yet, instead of deleting it", () => {
    const pending = { id: inexpressible.id, attempts: 1, attemptsLastTimestamp: 0 };
    const { nextState } = syncModule.diffLocalToDistant(local([account1], [pending]), [
      legacyEntry(account1),
      legacyEntry(inexpressible),
    ]);
    expect(nextState).toEqual({
      descriptors: [serialized(account1)],
      unmigrated: [legacyEntry(inexpressible)],
    });
  });

  it("carries a v1 entry with the fields a newer version wrote", () => {
    const pending = { id: inexpressible.id, attempts: 1, attemptsLastTimestamp: 0 };
    const entry = { ...legacyEntry(inexpressible), extra: "kept" };
    const { nextState } = syncModule.diffLocalToDistant(local([], [pending]), [entry]);
    expect(nextState).toEqual({ descriptors: [], unmigrated: [entry] });
  });

  it("replaces a carried v1 entry by its descriptor once the imported account expresses one", () => {
    const { hasChanges, nextState } = syncModule.diffLocalToDistant(local([inexpressibleOnce]), {
      descriptors: [],
      unmigrated: [legacyEntry(inexpressible)],
    });
    expect(hasChanges).toBe(true);
    expect(nextState).toEqual({ descriptors: [serialized(inexpressibleOnce)] });
  });

  it("replaces a migrated v1 entry by the descriptor of the local account of that id", () => {
    const local1 = { ...account1, xpub: "local-xpub" };
    const keyedOnXpub = bindDescriptorsCtx({
      ...ctx,
      toDescriptor: identity =>
        toDescriptor({
          ...identity,
          id: identity.xpub === "local-xpub" ? `${identity.id}:local` : identity.id,
        }),
    });
    const { nextState } = keyedOnXpub.diffLocalToDistant(local([local1]), [legacyEntry(account1)]);
    expect(nextState).toEqual({
      descriptors: [
        serializeAccountDescriptor(toDescriptor({ ...local1, id: `${local1.id}:local` })),
      ],
    });
  });

  it("keeps entries and fields written by a newer version", () => {
    const latest = {
      descriptors: [serialized(account1), "account:3:future"],
      contexts: { anything: true },
    };
    const { nextState } = syncModule.diffLocalToDistant(local([account1, account2]), latest);
    expect(nextState).toEqual({
      descriptors: [serialized(account1), "account:3:future", serialized(account2)],
      contexts: { anything: true },
    });
  });

  it("is stable on its own output", () => {
    const first = syncModule.diffLocalToDistant(local([account1, account2]), [
      legacyEntry(account1),
    ]);
    expect(
      syncModule.diffLocalToDistant(local([account1, account2]), first.nextState).hasChanges,
    ).toBe(false);
  });
});

describe("resolveIncrementalUpdate", () => {
  it("ignores a missing incoming state", async () => {
    expect(await syncModule.resolveIncrementalUpdate(local([]), null, null)).toEqual({
      hasChanges: false,
    });
  });

  it("ignores the same content in a different object", async () => {
    const latest = { descriptors: [serialized(account1)] };
    const incoming = { descriptors: [serialized(account1)] };
    expect(await syncModule.resolveIncrementalUpdate(local([account1]), latest, incoming)).toEqual({
      hasChanges: false,
    });
  });

  it("rebuilds an added account from its descriptor", async () => {
    const result = await syncModule.resolveIncrementalUpdate(
      local([account1]),
      { descriptors: [serialized(account1)] },
      { descriptors: [serialized(account1), serialized(account2)] },
    );
    expect(placeholders).toHaveBeenCalledTimes(1);
    expect(result.hasChanges && result.update.added.map(a => a.id)).toEqual([account2.id]);
  });

  it("removes an account deleted on another instance", async () => {
    const result = await syncModule.resolveIncrementalUpdate(
      local([account1, account2]),
      { descriptors: [serialized(account1), serialized(account2)] },
      { descriptors: [serialized(account1)] },
    );
    expect(result.hasChanges && result.update.removed).toEqual([account2.id]);
  });

  it("reads a raw v1 payload written by an older version", async () => {
    const result = await syncModule.resolveIncrementalUpdate(local([]), null, [
      legacyEntry(account1),
    ]);
    expect(placeholders).toHaveBeenCalledTimes(1);
    expect(result.hasChanges && result.update.added.map(a => a.id)).toEqual([account1.id]);
  });

  it("sees no change when another instance migrates the v1 array", async () => {
    const result = await syncModule.resolveIncrementalUpdate(
      local([account1]),
      [legacyEntry(account1)],
      { descriptors: [serialized(account1)] },
    );
    expect(result).toEqual({ hasChanges: false });
  });

  it("keeps a legacy-id import pending when another instance migrates the v1 array", async () => {
    const info = { id: failing.id, attempts: 3, attemptsLastTimestamp: Date.now() };
    const result = await syncModule.resolveIncrementalUpdate(
      local([], [info]),
      [legacyEntry(failing)],
      { descriptors: [serialized(failing)] },
    );
    const infos = result.hasChanges ? result.update.nonImportedAccountInfos : [];
    expect(infos).toEqual([{ ...info, id: serialized(failing) }]);
    const latest = { descriptors: [serialized(failing)] };
    expect(syncModule.diffLocalToDistant(local([], infos), latest).hasChanges).toBe(false);
  });

  it("does not remove the account a carried v1 entry turned into a descriptor", async () => {
    const result = await syncModule.resolveIncrementalUpdate(
      local([inexpressibleOnce]),
      { descriptors: [], unmigrated: [legacyEntry(inexpressible)] },
      { descriptors: [serialized(inexpressibleOnce)] },
    );
    expect(result).toEqual({ hasChanges: false });
  });

  it("replaces a local account lacking its key by the one rebuilt from another instance's descriptor", async () => {
    const latest = { descriptors: [], unmigrated: [legacyEntry(inexpressible)] };
    const incoming = { descriptors: [serialized(inexpressibleOnce)] };
    const result = await syncModule.resolveIncrementalUpdate(
      local([inexpressible]),
      latest,
      incoming,
    );
    expect(result.hasChanges).toBe(true);
    if (!result.hasChanges) return;
    const after = syncModule.applyUpdate(local([inexpressible]), result.update);
    expect(after.list.map(a => a.xpub)).toEqual(["now-expressible"]);
    expect(syncModule.diffLocalToDistant(after, incoming).hasChanges).toBe(false);
  });

  it("imports a carried v1 entry with the legacy placeholder", async () => {
    const result = await syncModule.resolveIncrementalUpdate(local([]), null, {
      descriptors: [],
      unmigrated: [legacyEntry(inexpressible)],
    });
    expect(placeholders).not.toHaveBeenCalled();
    expect(result.hasChanges && result.update.added.map(a => a.id)).toEqual([inexpressible.id]);
  });

  it("records a failed import under the descriptor, then backs off", async () => {
    const incoming = { descriptors: [serialized(failing)] };
    const first = await syncModule.resolveIncrementalUpdate(local([]), null, incoming);
    expect(first.hasChanges && first.update.nonImportedAccountInfos).toEqual([
      expect.objectContaining({ id: serialized(failing), attempts: 1 }),
    ]);
    const infos = first.hasChanges ? first.update.nonImportedAccountInfos : [];
    expect(await syncModule.resolveIncrementalUpdate(local([], infos), incoming, incoming)).toEqual(
      {
        hasChanges: false,
      },
    );
  });

  it("rekeys a non-imported info persisted by an older version under its legacy id", async () => {
    const info = { id: failing.id, attempts: 3, attemptsLastTimestamp: Date.now() };
    const v1 = [legacyEntry(failing)];
    const result = await syncModule.resolveIncrementalUpdate(local([], [info]), v1, v1);
    expect(result.hasChanges && result.update.nonImportedAccountInfos).toEqual([
      { ...info, id: serialized(failing) },
    ]);
  });
});

describe("applyUpdate", () => {
  it("applies a resolved update without mutating the local state", async () => {
    const before = local([account1]);
    const frozen = Object.freeze({ ...before, list: Object.freeze([...before.list]) });
    const result = await syncModule.resolveIncrementalUpdate(frozen as typeof before, null, {
      descriptors: [serialized(account1), serialized(account3)],
    });
    expect(result.hasChanges).toBe(true);
    if (!result.hasChanges) return;
    const after = syncModule.applyUpdate(frozen as typeof before, result.update);
    expect(after.list.map(a => a.id)).toEqual([account1.id, account3.id]);
    expect(before.list).toHaveLength(1);
  });
});
