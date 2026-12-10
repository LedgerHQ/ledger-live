import type { PersistedCAL } from "@domain/api-currency-token";
import storage from "LLM/storage";
import type { AccountRaw } from "@ledgerhq/types-live";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createMMKV } from "react-native-mmkv";
import asyncStorageWrapper, { CHUNK_SIZE, CHUNKED_KEY } from "LLM/storage/asyncStorageWrapper";
import { STORAGE_TYPE } from "LLM/storage/constants";
import mmkvStorageWrapper from "LLM/storage/mmkvStorageWrapper";
import { accountPrivateInfoStore } from "@features/platform-account-private-info";
import { getAccounts, getCountervalues, saveAccounts, saveCryptoAssetsCacheState } from "./db";

describe("saveCryptoAssetsCacheState", () => {
  beforeEach(async () => {
    await storage.delete("cryptoAssetsCache");
  });

  it("saves a CAL cache that holds hashes but no token, so an eviction replaces stale tokens", async () => {
    const persisted: PersistedCAL = { version: 4, tokens: [], hashes: { ethereum: "new-hash" } };

    await saveCryptoAssetsCacheState(persisted);

    expect(await storage.get("cryptoAssetsCache")).toEqual(persisted);
  });

  it("does not save a CAL cache with neither tokens nor hashes", async () => {
    await saveCryptoAssetsCacheState({ version: 4, tokens: [] });

    expect(await storage.get("cryptoAssetsCache")).toBeFalsy();
  });
});

describe("getCountervalues", () => {
  const btcUsd = { latest: 1, "2026-11-01": 2 };
  const ethUsd = { latest: 3, "2026-11-01": 4 };

  beforeEach(async () => {
    await storage.delete(await storage.keys());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps each value with its own pair when a value in the middle is missing", async () => {
    await storage.save([
      ["countervalues.BTC USD", btcUsd],
      ["countervalues.ETH USD", ethUsd],
    ]);
    jest
      .spyOn(storage, "keys")
      .mockResolvedValue([
        "countervalues.BTC USD",
        "countervalues.SOL USD",
        "countervalues.ETH USD",
      ]);

    expect(await getCountervalues()).toEqual({
      "BTC USD": btcUsd,
      "ETH USD": ethUsd,
    });
  });

  it("returns an empty status when no countervalues are saved", async () => {
    expect(await getCountervalues()).toEqual({ status: {} });
  });
});

describe("saveAccounts", () => {
  beforeEach(async () => {
    await storage.delete(await storage.keys());
  });

  it("stores the version that the account model gives, so getAccounts reads it back", async () => {
    const stored = { data: { id: "btc-1" } as AccountRaw, version: 2 };

    await saveAccounts({ active: [stored] });

    expect(await getAccounts()).toEqual({ active: [stored] });
  });
});

const plainStorageDump = async () => {
  const asyncKeys = await asyncStorageWrapper.keys();
  const asyncValues = await asyncStorageWrapper.get<unknown>([...asyncKeys]);
  const mmkvValues = mmkvStorageWrapper.get<unknown>(mmkvStorageWrapper.keys());
  return JSON.stringify([asyncKeys, asyncValues, mmkvStorageWrapper.keys(), mmkvValues]);
};
/** Raw AsyncStorage content, chunks included: the wrapper's keys() hides them. */
const rawAsyncStorageDump = async () => {
  const keys = await AsyncStorage.getAllKeys();
  return JSON.stringify(await AsyncStorage.multiGet(keys));
};
const wipePrivateStore = async () =>
  accountPrivateInfoStore.remove(await accountPrivateInfoStore.keys());

/** Makes the private store fail the next removals, as it does while the keychain cannot be read. */
const failNextRemovals = (times = 1) => {
  const spy = jest.spyOn(accountPrivateInfoStore, "remove");
  for (let i = 0; i < times; i++) spy.mockRejectedValueOnce(new Error("unavailable"));
};

/** The storage initializer fails: the session stays on AsyncStorage. */
const fallBackToAsyncStorage = () => {
  const state = storage.getState();
  jest
    .spyOn(storage, "getState")
    .mockReturnValue({ ...state, storageType: STORAGE_TYPE.ASYNC_STORAGE });
  jest.spyOn(storage, "keys").mockImplementation(() => asyncStorageWrapper.keys());
  jest
    .spyOn(storage, "get")
    .mockImplementation(((key: string | string[]) =>
      asyncStorageWrapper.get(key)) as typeof storage.get);
  jest
    .spyOn(storage, "save")
    .mockImplementation(((key: string | [string, unknown][], value?: unknown) =>
      asyncStorageWrapper.save(key as string, value)) as typeof storage.save);
  jest
    .spyOn(storage, "delete")
    .mockImplementation(((key: string | string[]) =>
      asyncStorageWrapper.delete(key)) as typeof storage.delete);
};

/** A session that cannot open the store loads the account, changes it and saves it. */
const saveWhileUnavailable = async (change: Partial<AccountRaw>) => {
  jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
  const [loaded] = (await getAccounts()).active;
  await saveAccounts({
    active: [{ ...loaded, data: { ...loaded.data, ...change } as AccountRaw }],
  });
  jest.restoreAllMocks();
};

const withUtxos = (data: AccountRaw, utxos: unknown[]) =>
  ({ ...data, bitcoinResources: { utxos } }) as unknown as AccountRaw;

describe("account private info", () => {
  const VIEWING_KEY = "uview1testfixture0123456789";
  const MEMO = "memo that must stay private";
  const ENTERED_RECIPIENT = "u1recipient-the-user-entered";
  const privateInfo = {
    ufvk: VIEWING_KEY,
    transactions: [{ hash: "tx-1", memo: MEMO }],
    syncState: { height: 42 },
  };
  /** A shielded receive and a pending shielded send: both carry the memo. */
  const operations = [
    {
      id: "op-1",
      hash: "tx-1",
      type: "IN",
      value: "5",
      date: "2026-12-01T10:00:00.000Z",
      extra: { memo: MEMO },
    },
  ];
  const pendingOperations = [
    {
      id: "op-2",
      hash: "tx-2",
      type: "OUT",
      value: "2",
      date: "2026-12-02T10:00:00.000Z",
      recipients: [ENTERED_RECIPIENT],
      extra: { memo: MEMO, zcashPrivate: true },
    },
  ];
  /** The balances of an account with private info include its shielded total. */
  const SHIELDED_ROW_VALUE = "4321";
  const balances = {
    operationsCount: 2,
    balance: "7000",
    spendableBalance: "6000",
    balances: [{ pool: "ironwood", private: true, value: SHIELDED_ROW_VALUE, locked: "12" }],
    balanceHistoryCache: { DAY: { latestDate: 1, balances: [7000] } },
  };
  /**
   * An account with private info holds its shielded history and total. One without has neither,
   * as its plain record reads once they are moved out.
   */
  const BLOCK_HEIGHT = 100;
  const makeAccount = (id: string, withPrivateInfo = true) =>
    ({
      id,
      currencyId: "zcash",
      blockHeight: BLOCK_HEIGHT,
      ...(withPrivateInfo
        ? { privateInfo, operations, pendingOperations, ...balances }
        : { operations: [], pendingOperations: [], balance: "0", spendableBalance: "0" }),
    }) as unknown as AccountRaw;
  /** What a save writes to the store: the entry, with the revision a record names it by. */
  const storedEntry = () => ({ ...privateEntry(), revision: expect.any(String) });
  const privateEntry = (info: unknown = privateInfo) => ({
    privateInfo: info,
    operations,
    pendingOperations,
    ...balances,
    blockHeight: BLOCK_HEIGHT,
  });
  /** Within two hours of the oldest fixture date: an unconfirmed operation is dropped after that. */
  const NOW = new Date("2026-11-30T11:00:00.000Z");
  const clockOnlyDate = [
    "hrtime",
    "nextTick",
    "performance",
    "queueMicrotask",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "requestIdleCallback",
    "cancelIdleCallback",
    "setImmediate",
    "clearImmediate",
    "setInterval",
    "clearInterval",
    "setTimeout",
    "clearTimeout",
  ] as const;
  beforeEach(async () => {
    jest.useFakeTimers({ now: NOW, doNotFake: [...clockOnlyDate] });
    await storage.delete(await storage.keys());
    await wipePrivateStore();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("keeps private info out of plain storage", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });

    const record = (await storage.get("accounts.active.acc-1")) as
      | { data: Record<string, unknown> }
      | undefined;
    expect(record?.data).not.toHaveProperty("privateInfo");
    expect(record?.data).not.toHaveProperty("operationsCount");
    const dump = await plainStorageDump();
    expect(dump).toContain("acc-1");
    expect(dump).not.toContain("uview");
    expect(dump).not.toContain(MEMO);
    expect(dump).not.toContain(balances.balance);
    expect(dump).not.toContain(balances.spendableBalance);
    expect(dump).not.toContain(SHIELDED_ROW_VALUE);
  });

  it("gives the account back with its private info", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });

    const { active } = await getAccounts();

    expect(active).toHaveLength(1);
    expect(active[0].data).toEqual(makeAccount("acc-1"));
  });

  it("loads the account without private info when the key is gone", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    await wipePrivateStore();

    const { active } = await getAccounts();

    expect(active).toHaveLength(1);
    expect(active[0].data).toEqual(makeAccount("acc-1", false));
  });

  it("loads every account when one private entry cannot be parsed", async () => {
    await saveAccounts({
      active: [
        { data: makeAccount("acc-1"), version: 1 },
        { data: makeAccount("acc-2"), version: 1 },
      ],
    });
    createMMKV({ id: "account-private-info" }).set("acc-1", "{not json");

    const { active } = await getAccounts();

    expect(active.map(({ data }) => data)).toEqual([
      makeAccount("acc-1", false),
      makeAccount("acc-2"),
    ]);
  });

  it("moves a legacy plain copy to the private store", async () => {
    await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);

    const { active } = await getAccounts();

    expect(active[0].data).toEqual(makeAccount("acc-1"));
    const record = (await storage.get("accounts.active.acc-1")) as
      | { data: Record<string, unknown> }
      | undefined;
    expect(record?.data).not.toHaveProperty("privateInfo");
    expect(await accountPrivateInfoStore.get("acc-1")).toEqual(storedEntry());
    expect(await storage.get("accounts.active.acc-1")).toMatchObject({
      privateDataRevision: ((await accountPrivateInfoStore.get("acc-1")) as { revision: string })
        .revision,
    });
    expect(await plainStorageDump()).not.toContain("uview");
    expect(await plainStorageDump()).not.toContain(MEMO);
  });

  it("prefers the private store when a crash left an entry newer than its record", async () => {
    const newerPrivateInfo = { ...privateInfo, syncState: { height: 43 } };
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    // The entry is written first: the record write was cut short.
    await accountPrivateInfoStore.set([["acc-1", privateEntry(newerPrivateInfo)]]);

    const { active } = await getAccounts();

    expect(active[0].data).toEqual({ ...makeAccount("acc-1"), privateInfo: newerPrivateInfo });
    expect(await plainStorageDump()).not.toContain("uview");
  });

  it("keeps the operations of an account without private info in its record", async () => {
    const transparent = { ...makeAccount("acc-1", false), balance: "3", operations } as AccountRaw;
    await saveAccounts({ active: [{ data: transparent, version: 1 }] });

    expect(await accountPrivateInfoStore.keys()).toEqual([]);
    expect((await getAccounts()).active[0].data).toEqual(transparent);
  });

  it("does not attach an entry to a record written without private data before the entry went", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    // The app stopped after the record write, before the entry was removed.
    await storage.save([
      ["accounts.active.acc-1", { data: makeAccount("acc-1", false), version: 1 }],
    ]);

    const { active } = await getAccounts();

    expect(active[0].data).toEqual(makeAccount("acc-1", false));
    expect(await accountPrivateInfoStore.keys()).toEqual([]);
  });

  it("marks in the record whether its private data is in the store", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    expect(await storage.get("accounts.active.acc-1")).toMatchObject({ privateDataInStore: true });

    await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });
    expect(await storage.get("accounts.active.acc-1")).not.toHaveProperty("privateDataInStore");
  });

  it("leaves a legacy plain copy in place while the private store cannot take it", async () => {
    await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
    jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

    const { active } = await getAccounts();

    expect(active[0].data).toEqual(makeAccount("acc-1"));
    const record = (await storage.get("accounts.active.acc-1")) as
      | { data: Record<string, unknown> }
      | undefined;
    expect(record?.data).toHaveProperty("privateInfo");
  });

  it("loads the accounts and keeps the legacy record when rewriting it fails, then scrubs it on the next load", async () => {
    await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
    const save = storage.save.bind(storage);
    jest
      .spyOn(storage, "save")
      .mockImplementation((key, value) =>
        Array.isArray(key) ? Promise.reject(new Error("io")) : save(key as string, value),
      );

    const { active } = await getAccounts();

    expect(active[0].data).toEqual(makeAccount("acc-1"));
    expect(await storage.get("accounts.active.acc-1")).toMatchObject({
      data: expect.objectContaining({ privateInfo: expect.anything() }),
    });
    expect(await accountPrivateInfoStore.keys()).toEqual(["acc-1"]);

    jest.restoreAllMocks();
    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1"));
    expect(await storage.get("accounts.active.acc-1")).toMatchObject({ privateDataInStore: true });
    expect(await storage.get("accounts.active.acc-1")).not.toMatchObject({
      data: expect.objectContaining({ privateInfo: expect.anything() }),
    });
  });

  it("loads the accounts and keeps the legacy record when queueing the AsyncStorage cleanup fails", async () => {
    await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
    jest.spyOn(storage, "save").mockRejectedValue(new Error("io"));

    const { active } = await getAccounts();

    expect(active[0].data).toEqual(makeAccount("acc-1"));
    expect(await storage.get("accounts.active.acc-1")).toMatchObject({
      data: expect.objectContaining({ privateInfo: expect.anything() }),
    });
  });

  describe("with a copy left in AsyncStorage by the move to MMKV", () => {
    beforeEach(async () => {
      await AsyncStorage.clear();
    });

    afterEach(async () => {
      await AsyncStorage.clear();
    });

    it("scrubs the private info from the AsyncStorage copy too", async () => {
      expect(storage.getState().storageType).toBe(STORAGE_TYPE.MMKV);
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);

      const { active } = await getAccounts();

      expect(active[0].data).toEqual(makeAccount("acc-1"));
      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toEqual({
        data: makeAccount("acc-1", false),
        version: 1,
        privateDataInStore: true,
      });
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await rawAsyncStorageDump()).not.toContain(MEMO);
      expect(await plainStorageDump()).not.toContain("uview");
    });

    it("removes the chunks of a legacy record longer than a chunk", async () => {
      const longHistory = {
        ...privateInfo,
        transactions: [{ hash: "tx-1", memo: MEMO.padEnd(CHUNK_SIZE + 1, "x") }],
      };
      const legacy = { data: { ...makeAccount("acc-1"), privateInfo: longHistory }, version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      expect(await AsyncStorage.getAllKeys()).toContain(`accounts.active.acc-1${CHUNKED_KEY}1`);

      await getAccounts();

      expect((await AsyncStorage.getAllKeys()).some(key => key.includes(CHUNKED_KEY))).toBe(false);
      expect(await rawAsyncStorageDump()).not.toContain(MEMO);
    });

    it("removes the old chunks when a save strips a chunked legacy record after migration failed on AsyncStorage", async () => {
      const longHistory = {
        ...privateInfo,
        transactions: [{ hash: "tx-1", memo: MEMO.padEnd(CHUNK_SIZE + 1, "x") }],
      };
      const legacyAccount = { ...makeAccount("acc-1"), privateInfo: longHistory } as AccountRaw;
      await asyncStorageWrapper.save([
        ["accounts.active.acc-1", { data: legacyAccount, version: 1 }],
      ]);
      expect(await AsyncStorage.getAllKeys()).toContain(`accounts.active.acc-1${CHUNKED_KEY}1`);
      fallBackToAsyncStorage();
      jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

      const { active } = await getAccounts();
      expect(active[0].data).toEqual(legacyAccount);
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();

      await saveAccounts({ active });

      expect((await AsyncStorage.getAllKeys()).some(key => key.includes(CHUNKED_KEY))).toBe(false);
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await rawAsyncStorageDump()).not.toContain(MEMO);
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
      expect((await getAccounts()).active[0].data).toEqual(legacyAccount);
    });

    it("retries removing the old chunks on the next load when cleanup fails after a save strips a chunked legacy record on AsyncStorage", async () => {
      const longHistory = {
        ...privateInfo,
        transactions: [{ hash: "tx-1", memo: MEMO.padEnd(CHUNK_SIZE + 1, "x") }],
      };
      const legacyAccount = { ...makeAccount("acc-1"), privateInfo: longHistory } as AccountRaw;
      await asyncStorageWrapper.save([
        ["accounts.active.acc-1", { data: legacyAccount, version: 1 }],
      ]);
      fallBackToAsyncStorage();
      jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

      const { active } = await getAccounts();
      jest.spyOn(asyncStorageWrapper, "removeStaleChunks").mockRejectedValueOnce(new Error("io"));

      await saveAccounts({ active });

      expect(await storage.get("accounts.asyncStorageCleanup")).toEqual(["accounts.active.acc-1"]);
      expect(await AsyncStorage.getAllKeys()).toContain(`accounts.active.acc-1${CHUNKED_KEY}1`);

      const reloaded = await getAccounts();

      expect(reloaded.active[0].data).toEqual(legacyAccount);
      expect((await AsyncStorage.getAllKeys()).some(key => key.includes(CHUNKED_KEY))).toBe(false);
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await rawAsyncStorageDump()).not.toContain(MEMO);
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("only adds the claim to an AsyncStorage copy without private info", async () => {
      const olderCopy = { data: makeAccount("acc-1", false), version: 1 };
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", olderCopy]]);

      await getAccounts();

      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toEqual({
        ...olderCopy,
        privateDataInStore: true,
      });
      const saveSpy = jest.spyOn(asyncStorageWrapper, "save");
      await storage.save("accounts.asyncStorageCleanup", ["accounts.active.acc-1"]);
      await getAccounts();
      expect(saveSpy).not.toHaveBeenCalled();
    });

    it("keeps the private data when a later session falls back to the AsyncStorage copy", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      await getAccounts();
      fallBackToAsyncStorage();

      const { active } = await getAccounts();
      jest.restoreAllMocks();

      expect(active[0].data).toEqual(makeAccount("acc-1"));
      expect(await accountPrivateInfoStore.get("acc-1")).toEqual(storedEntry());
    });

    it("keeps a newer entry when a fallback to AsyncStorage reads the copy a failed cleanup left", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      const newer = {
        ...makeAccount("acc-1"),
        privateInfo: { ...privateInfo, syncState: { height: 43 } },
        balance: "9000",
        operationsCount: 3,
        operations: [
          { ...operations[0], id: "op-3", hash: "tx-3", date: "2026-12-03T10:00:00.000Z" },
          ...operations,
        ],
      } as AccountRaw & { privateInfo: typeof privateInfo };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      jest.spyOn(asyncStorageWrapper, "save").mockRejectedValueOnce(new Error("io"));
      await getAccounts();
      expect(await rawAsyncStorageDump()).toContain("uview");
      jest.restoreAllMocks();
      await saveAccounts({ active: [{ data: newer, version: 1 }] });
      fallBackToAsyncStorage();

      const { active } = await getAccounts();
      const entry = await accountPrivateInfoStore.get("acc-1");
      if (
        typeof entry !== "object" ||
        entry === null ||
        !("revision" in entry) ||
        typeof entry.revision !== "string"
      ) {
        throw new Error("Expected a private-store entry with a string revision");
      }
      jest.restoreAllMocks();

      expect(active[0].data).toEqual(newer);
      expect(entry).toMatchObject({
        privateInfo: newer.privateInfo,
        balance: "9000",
        operations: newer.operations,
      });
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await rawAsyncStorageDump()).not.toContain(MEMO);
      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toMatchObject({
        privateDataInStore: true,
        privateDataRevision: entry?.revision,
      });
    });

    it("keeps the entries of the accounts a fallback to AsyncStorage does not see", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      await getAccounts();
      // Added after the move to MMKV: AsyncStorage has no copy of it.
      await saveAccounts({
        active: [...(await getAccounts()).active, { data: makeAccount("acc-2"), version: 1 }],
      });
      fallBackToAsyncStorage();

      const { active } = await getAccounts();
      // The account is removed during the fallback session.
      await saveAccounts({ active: active.filter(({ data }) => data.id !== "acc-1") });
      jest.restoreAllMocks();

      expect(active.map(({ data }) => data.id)).toEqual(["acc-1"]);
      expect((await accountPrivateInfoStore.keys()).sort()).toEqual(["acc-1", "acc-2"]);
      expect((await getAccounts()).active.map(({ data }) => data)).toEqual([
        makeAccount("acc-1"),
        makeAccount("acc-2"),
      ]);
    });

    it("keeps every entry when a fallback to AsyncStorage finds no account at all", async () => {
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      await getAccounts();
      fallBackToAsyncStorage();

      const { active } = await getAccounts();
      jest.restoreAllMocks();

      expect(active).toEqual([]);
      expect(await accountPrivateInfoStore.get("acc-1")).toEqual(storedEntry());
      expect((await getAccounts()).active.map(({ data }) => data)).toEqual([makeAccount("acc-1")]);
    });

    it("leaves the AsyncStorage copy and its cleanup for later while the store cannot take the legacy copy", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

      await getAccounts();

      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toEqual(legacy);
      jest.restoreAllMocks();

      await getAccounts();
      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toMatchObject({
        data: makeAccount("acc-1", false),
        privateDataInStore: true,
      });
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("scrubs the readable AsyncStorage copies when the read of another fails", async () => {
      await storage.save([
        ["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }],
        ["accounts.active.acc-2", { data: makeAccount("acc-2"), version: 1 }],
      ]);
      await asyncStorageWrapper.save([
        ["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }],
        ["accounts.active.acc-2", { data: makeAccount("acc-2"), version: 1 }],
      ]);
      const read = asyncStorageWrapper.read.bind(asyncStorageWrapper);
      jest
        .spyOn(asyncStorageWrapper, "read")
        .mockImplementation(key =>
          key === "accounts.active.acc-1" ? Promise.reject(new Error("io")) : read(key),
        );

      await getAccounts();

      expect(await asyncStorageWrapper.get("accounts.active.acc-2")).toMatchObject({
        data: makeAccount("acc-2", false),
      });
      expect(await storage.get("accounts.asyncStorageCleanup")).toEqual(["accounts.active.acc-1"]);
    });

    it("clears the cleanup list once the AsyncStorage copy is scrubbed", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);

      await getAccounts();

      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("retries the AsyncStorage cleanup on the next load after it failed", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      jest.spyOn(asyncStorageWrapper, "save").mockRejectedValueOnce(new Error("io"));

      await getAccounts();

      expect(await rawAsyncStorageDump()).toContain("uview");
      expect(await storage.get("accounts.asyncStorageCleanup")).toEqual(["accounts.active.acc-1"]);

      const { active } = await getAccounts();

      expect(active[0].data).toEqual(makeAccount("acc-1"));
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("keeps the cleanup list while the read of an AsyncStorage copy fails", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await storage.save([["accounts.active.acc-1", legacy]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      jest.spyOn(asyncStorageWrapper, "read").mockRejectedValueOnce(new Error("io"));

      const { active } = await getAccounts();

      expect(active[0].data).toEqual(makeAccount("acc-1"));
      expect(await rawAsyncStorageDump()).toContain("uview");
      expect(await storage.get("accounts.asyncStorageCleanup")).toEqual(["accounts.active.acc-1"]);

      await getAccounts();

      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("replaces a malformed AsyncStorage copy with the scrubbed primary record", async () => {
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      await AsyncStorage.setItem(
        "accounts.active.acc-1",
        `{"data":{"privateInfo":"${VIEWING_KEY}"`,
      );

      const { active } = await getAccounts();

      expect(active[0].data).toEqual(makeAccount("acc-1"));
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toMatchObject({
        data: makeAccount("acc-1", false),
        privateDataInStore: true,
      });
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("keeps a malformed AsyncStorage copy queued while its primary record cannot be read", async () => {
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      await getAccounts();
      await AsyncStorage.setItem(
        "accounts.active.acc-1",
        `{"data":{"privateInfo":"${VIEWING_KEY}"`,
      );
      await storage.save("accounts.asyncStorageCleanup", ["accounts.active.acc-1"]);
      const get = storage.get.bind(storage);
      jest
        .spyOn(storage, "get")
        .mockImplementation(key =>
          key === "accounts.active.acc-1" ? Promise.resolve(undefined) : get(key),
        );

      await getAccounts();

      expect(await storage.get("accounts.asyncStorageCleanup")).toEqual(["accounts.active.acc-1"]);
    });

    it("replaces a chunked AsyncStorage copy that lost a chunk, and removes its chunks", async () => {
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      await AsyncStorage.multiSet([
        ["accounts.active.acc-1", `${CHUNKED_KEY}2`],
        [`accounts.active.acc-1${CHUNKED_KEY}0`, `{"data":{"privateInfo":"${VIEWING_KEY}"`],
      ]);

      await getAccounts();

      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await AsyncStorage.getAllKeys()).not.toContain(`accounts.active.acc-1${CHUNKED_KEY}0`);
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("deletes the malformed AsyncStorage copy of an account removed since, chunks included", async () => {
      await asyncStorageWrapper.save([
        ["accounts.active.acc-10", { data: makeAccount("acc-10", false), version: 1 }],
      ]);
      await AsyncStorage.multiSet([
        ["accounts.active.acc-1", `${CHUNKED_KEY}2`],
        [`accounts.active.acc-1${CHUNKED_KEY}0`, `{"data":{"privateInfo":"${VIEWING_KEY}"`],
        [`accounts.active.acc-1${CHUNKED_KEY}1`, "not json"],
      ]);

      expect(await getAccounts()).toEqual({ active: [] });

      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await AsyncStorage.getAllKeys()).toEqual(["accounts.active.acc-10"]);
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("scrubs, once, the copy of an account removed since the move to MMKV", async () => {
      const removed = { data: makeAccount("acc-gone"), version: 1 };
      const transparent = { data: { ...makeAccount("btc-1", false), balance: "3" }, version: 1 };
      await asyncStorageWrapper.save([
        ["accounts.active.acc-gone", removed],
        ["accounts.active.btc-1", transparent],
      ]);

      expect(await getAccounts()).toEqual({ active: [] });

      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await rawAsyncStorageDump()).not.toContain(MEMO);
      expect(await asyncStorageWrapper.get("accounts.active.btc-1")).toEqual(transparent);
      expect(await storage.get("accounts.asyncStorageSweep")).toBe(true);
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();

      const getSpy = jest.spyOn(asyncStorageWrapper, "get");
      await getAccounts();
      expect(getSpy).not.toHaveBeenCalled();
    });

    it("lists the AsyncStorage copies again on the next load when listing them failed", async () => {
      await asyncStorageWrapper.save([
        ["accounts.active.acc-gone", { data: makeAccount("acc-gone"), version: 1 }],
      ]);
      jest.spyOn(asyncStorageWrapper, "keys").mockRejectedValueOnce(new Error("io"));

      expect(await getAccounts()).toEqual({ active: [] });
      expect(await storage.get("accounts.asyncStorageSweep")).toBeFalsy();

      await getAccounts();
      expect(await rawAsyncStorageDump()).not.toContain("uview");
    });

    it("finishes the cleanup once the last account is gone", async () => {
      const legacy = { data: makeAccount("acc-1"), version: 1 };
      await asyncStorageWrapper.save([["accounts.active.acc-1", legacy]]);
      await storage.save("accounts.asyncStorageCleanup", ["accounts.active.acc-1"]);

      expect(await getAccounts()).toEqual({ active: [] });
      expect(await rawAsyncStorageDump()).not.toContain("uview");
      expect(await storage.get("accounts.asyncStorageCleanup")).toBeFalsy();
    });

    it("still loads the accounts when AsyncStorage cannot be scrubbed", async () => {
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      jest.spyOn(asyncStorageWrapper, "removeStaleChunks").mockRejectedValueOnce(new Error("io"));

      const { active } = await getAccounts();

      expect(active[0].data).toEqual(makeAccount("acc-1"));
    });
  });

  it("deletes the private entry when the account is removed", async () => {
    await saveAccounts({
      active: [
        { data: makeAccount("acc-1"), version: 1 },
        { data: makeAccount("acc-2"), version: 1 },
      ],
    });

    await saveAccounts({ active: [{ data: makeAccount("acc-2"), version: 1 }] });

    expect(await accountPrivateInfoStore.keys()).toEqual(["acc-2"]);
  });

  it("keeps the private data of an account loaded while the store was unavailable", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    // For the session, the store cannot be opened.
    jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
    const { active } = await getAccounts();
    expect(active[0].data).toEqual(makeAccount("acc-1", false));

    await saveAccounts({ active });
    expect(await storage.get("accounts.active.acc-1")).toMatchObject({ privateDataInStore: true });
    jest.restoreAllMocks();

    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1"));
  });

  it("keeps the operations saved while the store was unavailable once it opens again", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
    const [loaded] = (await getAccounts()).active;
    const transparentSend = {
      id: "op-3",
      hash: "tx-3",
      type: "OUT",
      value: "1",
      date: "2026-12-03T10:00:00.000Z",
    };
    const transparentReceive = {
      id: "op-4",
      hash: "tx-4",
      type: "IN",
      value: "4",
      date: "2026-11-30T10:00:00.000Z",
    };
    await saveAccounts({
      active: [
        {
          ...loaded,
          data: {
            ...loaded.data,
            operations: [transparentReceive],
            pendingOperations: [transparentSend],
          } as unknown as AccountRaw,
        },
      ],
    });
    jest.restoreAllMocks();

    const { data } = (await getAccounts()).active[0];

    expect(data.operations).toEqual([...operations, transparentReceive]);
    expect(data.pendingOperations).toEqual([transparentSend, ...pendingOperations]);
  });

  it("keeps the entry of an account whose record cannot be read", async () => {
    await saveAccounts({
      active: [
        { data: makeAccount("acc-1"), version: 1 },
        { data: makeAccount("acc-2"), version: 1 },
      ],
    });
    // The bulk read leaves out a record it cannot parse, as the AsyncStorage backend does.
    const get = storage.get.bind(storage);
    jest
      .spyOn(storage, "get")
      .mockImplementation(((key: string | string[]) =>
        Array.isArray(key)
          ? get(key.filter(k => k !== "accounts.active.acc-1"))
          : get(key)) as typeof storage.get);

    const { active } = await getAccounts();
    jest.restoreAllMocks();

    expect(active.map(({ data }) => data.id)).toEqual(["acc-2"]);
    expect((await accountPrivateInfoStore.keys()).sort()).toEqual(["acc-1", "acc-2"]);
    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1"));
  });

  it("reconciles the public balance synced while the store was unavailable with the private one", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
    const [loaded] = (await getAccounts()).active;
    // A transparent sync without the private data: public balances only, and a new receive.
    const transparentReceive = {
      id: "op-4",
      hash: "tx-4",
      type: "IN",
      value: "300",
      date: "2026-12-03T10:00:00.000Z",
    };
    await saveAccounts({
      active: [
        {
          ...loaded,
          data: {
            ...loaded.data,
            blockHeight: BLOCK_HEIGHT + 20,
            balance: "3300",
            spendableBalance: "3200",
            balances: [
              { pool: "transparent", value: "3300", locked: "100" },
              { pool: "ironwood", private: true, value: "0", locked: "0" },
            ],
            operations: [transparentReceive],
          } as unknown as AccountRaw,
        },
      ],
    });
    jest.restoreAllMocks();

    const { data } = (await getAccounts()).active[0];

    // The stored private row: 4321, of which 12 locked.
    expect(data.balance).toBe("7621");
    expect(data.spendableBalance).toBe("7509");
    expect(data.balances).toEqual([
      { pool: "transparent", value: "3300", locked: "100" },
      { pool: "ironwood", private: true, value: SHIELDED_ROW_VALUE, locked: "12" },
    ]);
    expect(data.operations).toEqual([transparentReceive, ...operations]);
    expect(data.operationsCount).toBe(3);
    expect(data.balanceHistoryCache).toBeUndefined();
    expect(data.blockHeight).toBe(BLOCK_HEIGHT + 20);
  });

  it("keeps the entry's balances and height when the record write after it failed", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    const get = storage.get.bind(storage);
    const save = storage.save.bind(storage);
    const recordBeforeSync = await get("accounts.active.acc-1");
    const synced = {
      ...makeAccount("acc-1"),
      blockHeight: BLOCK_HEIGHT + 1,
      balance: "7100",
      spendableBalance: "6100",
    } as unknown as AccountRaw;
    await saveAccounts({ active: [{ data: synced, version: 1 }] });
    // As if the record write had failed: it is back to the one before the sync.
    await save([["accounts.active.acc-1", recordBeforeSync]]);

    const { data } = (await getAccounts()).active[0];

    expect(data.blockHeight).toBe(BLOCK_HEIGHT + 1);
    expect(data.balance).toBe("7100");
    expect(data.spendableBalance).toBe("6100");
  });

  describe("with family resources", () => {
    const utxo = (hash: string, value: string) => ({ hash, outputIndex: 0, value });

    it("restores the entry's UTXOs with its balance when the record write after it failed", async () => {
      await saveAccounts({
        active: [{ data: withUtxos(makeAccount("acc-1"), [utxo("a", "40")]), version: 1 }],
      });
      const recordBeforeReceive = await storage.get("accounts.active.acc-1");
      const received = withUtxos(
        { ...makeAccount("acc-1"), blockHeight: BLOCK_HEIGHT + 1, balance: "7030" } as AccountRaw,
        [utxo("a", "40"), utxo("b", "30")],
      );
      await saveAccounts({ active: [{ data: received, version: 1 }] });
      await storage.save([["accounts.active.acc-1", recordBeforeReceive]]);

      const { data } = (await getAccounts()).active[0];

      expect(data.balance).toBe("7030");
      expect(data).toMatchObject({
        bitcoinResources: { utxos: [utxo("a", "40"), utxo("b", "30")] },
      });
    });

    it("keeps the record's UTXOs when it holds public state saved while the store was unavailable", async () => {
      await saveAccounts({
        active: [{ data: withUtxos(makeAccount("acc-1"), [utxo("a", "40")]), version: 1 }],
      });

      await saveWhileUnavailable({
        balance: "70",
        spendableBalance: "70",
        bitcoinResources: { utxos: [utxo("a", "40"), utxo("b", "30")] },
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data).toMatchObject({
        bitcoinResources: { utxos: [utxo("a", "40"), utxo("b", "30")] },
      });
    });
  });

  describe("with public state saved while the store was unavailable", () => {
    const transparentBalances = {
      balance: "3300",
      spendableBalance: "3200",
      balances: [
        { pool: "transparent", value: "3300", locked: "100" },
        { pool: "ironwood", private: true, value: "0", locked: "0" },
      ],
    };
    it("reconciles a public balance synced at the block height of the entry", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });

      await saveWhileUnavailable(transparentBalances as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.blockHeight).toBe(BLOCK_HEIGHT);
      expect(data.balance).toBe("7621");
      expect(data.spendableBalance).toBe("7509");
      expect(data.balances).toEqual([
        { pool: "transparent", value: "3300", locked: "100" },
        { pool: "ironwood", private: true, value: SHIELDED_ROW_VALUE, locked: "12" },
      ]);
    });

    it("keeps the entry's balances when only the operations changed", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      const pendingSend = {
        id: "op-3",
        hash: "tx-3",
        type: "OUT",
        value: "1",
        date: "2026-12-03T10:00:00.000Z",
      };

      await saveWhileUnavailable({
        pendingOperations: [pendingSend],
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.pendingOperations).toEqual([pendingSend, ...pendingOperations]);
      expect(data.balance).toBe(balances.balance);
      expect(data.spendableBalance).toBe(balances.spendableBalance);
      expect(data.blockHeight).toBe(BLOCK_HEIGHT);
    });

    it("keeps the stored private metadata of an operation recreated from public data", async () => {
      const shieldedOperation = {
        ...operations[0],
        extra: { memo: MEMO, zcashPrivate: true, inputs: ["old"] },
      };
      await saveAccounts({
        active: [
          {
            data: { ...makeAccount("acc-1"), operations: [shieldedOperation] } as AccountRaw,
            version: 1,
          },
        ],
      });
      const recreated = { ...shieldedOperation, value: "6", extra: { inputs: ["new"] } };

      await saveWhileUnavailable({ operations: [recreated] } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.operations).toEqual([
        { ...recreated, extra: { inputs: ["new"], memo: MEMO, zcashPrivate: true } },
      ]);
    });

    it("preserves the shielded recipient of an already-confirmed shielding send without overwriting public updates", async () => {
      const confirmedShieldingSend = {
        id: "op-shield-out",
        hash: "tx-shield-out",
        type: "OUT",
        value: "5",
        date: "2026-12-02T10:00:00.000Z",
        recipients: [ENTERED_RECIPIENT],
        extra: { memo: MEMO, zcashPrivate: true, inputs: ["old"] },
      };
      const publicSend = {
        id: "op-public-out",
        hash: "tx-public-out",
        type: "OUT",
        value: "3",
        date: "2026-12-01T10:00:00.000Z",
        recipients: ["t1old-recipient"],
        extra: { inputs: ["public-old"] },
      };
      await saveAccounts({
        active: [
          {
            data: {
              ...makeAccount("acc-1"),
              operations: [confirmedShieldingSend, publicSend],
              pendingOperations: [],
            } as unknown as AccountRaw,
            version: 1,
          },
        ],
      });
      const recreatedShieldingSend = {
        ...confirmedShieldingSend,
        value: "6",
        recipients: ["t1transparent-change"],
        extra: { inputs: ["new"] },
      };
      const updatedPublicSend = {
        ...publicSend,
        recipients: ["t1updated-recipient"],
        extra: { inputs: ["public-new"] },
      };

      await saveWhileUnavailable({
        operations: [recreatedShieldingSend, updatedPublicSend],
        pendingOperations: [],
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.operations).toEqual([
        {
          ...recreatedShieldingSend,
          recipients: [ENTERED_RECIPIENT],
          extra: { inputs: ["new"], memo: MEMO, zcashPrivate: true },
        },
        updatedPublicSend,
      ]);
    });

    it("reconciles a stored shielded send with a same-hash transparent OUT without duplicating it or inflating operationsCount", async () => {
      const storedShieldedSend = {
        id: "acc-1-tx-cross-SHIELDED_TX_IRONWOOD_OUT",
        hash: "tx-cross",
        type: "SHIELDED_TX_IRONWOOD_OUT",
        value: "5",
        date: "2026-12-02T10:00:00.000Z",
        recipients: [ENTERED_RECIPIENT],
        extra: {
          memo: MEMO,
          zcashPrivate: true,
          zcashShielded: true,
          shieldedNullifiers: ["nullifier-1"],
        },
      };
      await saveAccounts({
        active: [
          {
            data: {
              ...makeAccount("acc-1"),
              operations: [storedShieldedSend],
              pendingOperations: [],
              operationsCount: 1,
            } as unknown as AccountRaw,
            version: 1,
          },
        ],
      });
      const syncedTransparentOut = {
        id: "acc-1-tx-cross-OUT",
        hash: "tx-cross",
        type: "OUT",
        value: "5",
        date: "2026-12-02T10:00:00.000Z",
        recipients: ["t1transparent-change"],
        extra: { inputs: ["utxo-1"] },
      };

      await saveWhileUnavailable({
        operations: [syncedTransparentOut],
        pendingOperations: [],
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.operations).toEqual([
        {
          ...syncedTransparentOut,
          recipients: [ENTERED_RECIPIENT],
          extra: {
            inputs: ["utxo-1"],
            memo: MEMO,
            zcashPrivate: true,
            zcashShielded: true,
            shieldedNullifiers: ["nullifier-1"],
          },
        },
      ]);
      expect(data.operationsCount).toBe(1);
    });

    it("keeps both legs of opposite-direction self-transfers and leaves private metadata on the shielded leg", async () => {
      const deshieldedOut = {
        id: "acc-1-tx-deshield-SHIELDED_TX_IRONWOOD_OUT",
        hash: "tx-deshield",
        type: "SHIELDED_TX_IRONWOOD_OUT",
        value: "5",
        date: "2026-12-02T10:00:00.000Z",
        recipients: ["t1self"],
        extra: { memo: MEMO, zcashPrivate: true },
      };
      const shieldedIn = {
        id: "acc-1-tx-shield-SHIELDED_TX_IRONWOOD_IN",
        hash: "tx-shield",
        type: "SHIELDED_TX_IRONWOOD_IN",
        value: "3",
        date: "2026-12-01T10:00:00.000Z",
        recipients: ["u1self"],
        extra: { memo: "shield to self" },
      };
      await saveAccounts({
        active: [
          {
            data: {
              ...makeAccount("acc-1"),
              operations: [deshieldedOut, shieldedIn],
              pendingOperations: [],
              operationsCount: 2,
            } as unknown as AccountRaw,
            version: 1,
          },
        ],
      });
      const deshieldedIn = {
        id: "acc-1-tx-deshield-IN",
        hash: "tx-deshield",
        type: "IN",
        value: "5",
        date: "2026-12-02T10:00:01.000Z",
        recipients: ["t1self"],
        extra: {},
      };
      const shieldedOut = {
        id: "acc-1-tx-shield-OUT",
        hash: "tx-shield",
        type: "OUT",
        value: "3",
        date: "2026-12-01T10:00:01.000Z",
        recipients: ["t1change"],
        extra: { inputs: ["utxo-1"] },
      };

      await saveWhileUnavailable({
        operations: [deshieldedIn, shieldedOut],
        pendingOperations: [],
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.operations).toEqual([deshieldedIn, deshieldedOut, shieldedOut, shieldedIn]);
      expect(data.operationsCount).toBe(4);
    });

    describe("with a stored operation a synced one replaced or that expired", () => {
      const transparentOperation = (id: string, overrides: Record<string, unknown> = {}) => ({
        id,
        hash: `hash-${id}`,
        type: "OUT",
        value: "1",
        date: "2026-11-30T10:30:00.000Z",
        extra: { inputs: [`utxo-${id}`] },
        ...overrides,
      });
      const seed = (stored: unknown[], operationsCount: number) =>
        saveAccounts({
          active: [
            {
              data: {
                ...makeAccount("acc-1"),
                operations: stored,
                operationsCount,
              } as unknown as AccountRaw,
              version: 1,
            },
          ],
        });

      it("drops a stored transaction that a confirmed one replaced, and counts it out", async () => {
        const replaced = transparentOperation("A", { extra: { inputs: ["shared"] } });
        const unrelated = transparentOperation("X", { date: "2026-11-30T10:10:00.000Z" });
        const replacement = transparentOperation("B", {
          blockHeight: BLOCK_HEIGHT + 1,
          extra: { inputs: ["shared"] },
          date: "2026-11-30T10:40:00.000Z",
        });
        const received = transparentOperation("Y", { type: "IN", extra: {} });
        await seed([replaced, unrelated], 2);

        await saveWhileUnavailable({
          operations: [replacement, received],
        } as unknown as Partial<AccountRaw>);

        const { data } = (await getAccounts()).active[0];
        expect(data.operations.map(({ id }) => id)).toEqual(["B", "Y", "X"]);
        expect(data.operationsCount).toBe(3);
      });

      it("keeps the operation count when the replacement stands for the stored transaction", async () => {
        const replaced = transparentOperation("A", { extra: { inputs: ["shared"] } });
        const replacement = transparentOperation("B", {
          blockHeight: BLOCK_HEIGHT + 1,
          extra: { inputs: ["shared"] },
        });
        await seed([replaced], 1);

        await saveWhileUnavailable({ operations: [replacement] } as unknown as Partial<AccountRaw>);

        const { data } = (await getAccounts()).active[0];
        expect(data.operations.map(({ id }) => id)).toEqual(["B"]);
        expect(data.operationsCount).toBe(1);
      });

      it("drops a stored unconfirmed operation older than the expiry, and counts it out", async () => {
        const expired = transparentOperation("A", { date: "2026-11-30T08:00:00.000Z" });
        const unrelated = transparentOperation("X");
        const received = transparentOperation("Y", { type: "IN", extra: {} });
        await seed([expired, unrelated], 2);

        await saveWhileUnavailable({ operations: [received] } as unknown as Partial<AccountRaw>);

        const { data } = (await getAccounts()).active[0];
        expect(data.operations.map(({ id }) => id)).toEqual(["Y", "X"]);
        expect(data.operationsCount).toBe(2);
      });
    });

    it("keeps the public state through a later save that did not change it", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      await saveWhileUnavailable({
        blockHeight: BLOCK_HEIGHT + 1,
        ...transparentBalances,
      } as unknown as Partial<AccountRaw>);

      await saveWhileUnavailable({});

      const { data } = (await getAccounts()).active[0];
      expect(data.blockHeight).toBe(BLOCK_HEIGHT + 1);
      expect(data.balance).toBe("7621");
    });

    it("restores the entry's balances and height when the record write after it failed", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      await saveWhileUnavailable({
        blockHeight: BLOCK_HEIGHT + 1,
        ...transparentBalances,
      } as unknown as Partial<AccountRaw>);
      const recordWithPublicState = await storage.get("accounts.active.acc-1");
      expect(recordWithPublicState).toMatchObject({ publicStateSaved: { balances: true } });
      // Once the store opens again, a sync saves the merged account at a newer height.
      const [merged] = (await getAccounts()).active;
      await saveAccounts({
        active: [
          {
            ...merged,
            data: {
              ...merged.data,
              blockHeight: BLOCK_HEIGHT + 2,
              balance: "7700",
              spendableBalance: "7600",
            } as AccountRaw,
          },
        ],
      });
      // As if its record write had failed: the record is back to the one with the public state.
      await storage.save([["accounts.active.acc-1", recordWithPublicState]]);

      const { data } = (await getAccounts()).active[0];

      expect(data.blockHeight).toBe(BLOCK_HEIGHT + 2);
      expect(data.balance).toBe("7700");
      expect(data.spendableBalance).toBe("7600");
      expect(data.operations).toEqual(operations);
    });

    it("restores the entry when the record write failed after a save at the same height", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      await saveWhileUnavailable(transparentBalances as unknown as Partial<AccountRaw>);
      const recordWithPublicState = await storage.get("accounts.active.acc-1");
      const [merged] = (await getAccounts()).active;
      await saveAccounts({
        active: [{ ...merged, data: { ...merged.data, balance: "7650" } as AccountRaw }],
      });
      await storage.save([["accounts.active.acc-1", recordWithPublicState]]);

      const { data } = (await getAccounts()).active[0];

      expect(data.blockHeight).toBe(BLOCK_HEIGHT);
      expect(data.balance).toBe("7650");
    });
  });

  it("keeps the stored balances of an account saved unsynced while the store was unavailable", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
    const [loaded] = (await getAccounts()).active;
    // Loading the account fills in its default balance rows, and a save before any sync keeps them.
    await saveAccounts({
      active: [
        {
          ...loaded,
          data: {
            ...loaded.data,
            balances: [
              { pool: "transparent", value: "0", locked: "0" },
              { pool: "ironwood", private: true, value: "0", locked: "0" },
            ],
          } as unknown as AccountRaw,
        },
      ],
    });
    jest.restoreAllMocks();

    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1"));
  });

  it.each([
    ["no pending operation", []],
    [
      "another pending operation",
      [{ id: "op-5", hash: "tx-5", type: "OUT", value: "1", date: "2026-12-04T10:00:00.000Z" }],
    ],
  ])(
    "drops a stored pending operation that a sync while the store was unavailable confirmed, handing its metadata over, saved with %s",
    async (_, savedPendingOperations) => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
      const [loaded] = (await getAccounts()).active;
      const confirmedSend = {
        ...pendingOperations[0],
        type: "SHIELDED_OUT",
        recipients: ["address-recovered-from-the-transaction"],
        extra: { inputs: ["public"] },
        date: "2026-12-03T10:00:00.000Z",
      };
      await saveAccounts({
        active: [
          {
            ...loaded,
            data: {
              ...loaded.data,
              blockHeight: BLOCK_HEIGHT + 20,
              operations: [confirmedSend],
              pendingOperations: savedPendingOperations,
            } as unknown as AccountRaw,
          },
        ],
      });
      jest.restoreAllMocks();

      const { data } = (await getAccounts()).active[0];

      expect(data.operations).toEqual([
        {
          ...confirmedSend,
          recipients: [ENTERED_RECIPIENT],
          extra: { inputs: ["public"], memo: MEMO, zcashPrivate: true },
        },
        ...operations,
      ]);
      expect(data.pendingOperations).toEqual(savedPendingOperations);
    },
  );

  describe("with a stored pending send", () => {
    const pendingSend = (id: string, overrides: Record<string, unknown> = {}) => ({
      id,
      hash: `hash-${id}`,
      type: "OUT",
      value: "1",
      date: "2026-11-30T10:30:00.000Z",
      extra: { inputs: [`utxo-${id}`] },
      ...overrides,
    });
    const seedPending = (stored: unknown[]) =>
      saveAccounts({
        active: [
          {
            data: {
              ...makeAccount("acc-1"),
              pendingOperations: stored,
            } as unknown as AccountRaw,
            version: 1,
          },
        ],
      });

    it("drops it when a confirmed transaction spending the same inputs replaced it", async () => {
      const replaced = pendingSend("A", { extra: { inputs: ["shared"] } });
      const unrelated = pendingSend("X");
      const replacement = pendingSend("B", {
        blockHeight: BLOCK_HEIGHT + 1,
        extra: { inputs: ["shared"] },
        date: "2026-11-30T10:40:00.000Z",
      });
      await seedPending([replaced, unrelated]);

      await saveWhileUnavailable({
        operations: [replacement],
        pendingOperations: [],
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.operations.map(({ id }) => id)).toEqual(["op-1", "B"]);
      expect(data.pendingOperations.map(({ id }) => id)).toEqual(["X"]);
    });

    it("drops it when it is older than the expiry", async () => {
      const expired = pendingSend("A", { date: "2026-11-30T08:00:00.000Z" });
      const unrelated = pendingSend("X");
      await seedPending([expired, unrelated]);

      await saveWhileUnavailable({
        operations: [pendingSend("Y", { type: "IN", extra: {} })],
      } as unknown as Partial<AccountRaw>);

      const { data } = (await getAccounts()).active[0];
      expect(data.pendingOperations.map(({ id }) => id)).toEqual(["X"]);
    });
  });

  it("leaves an incoming operation alone when a pending send shares its hash", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    jest.spyOn(accountPrivateInfoStore, "isAvailable").mockResolvedValue(false);
    const [loaded] = (await getAccounts()).active;
    const incoming = {
      ...pendingOperations[0],
      id: "op-2-in",
      type: "SHIELDED_IN",
      recipients: ["own-address"],
      extra: {},
      date: "2026-12-03T10:00:00.000Z",
    };
    await saveAccounts({
      active: [
        {
          ...loaded,
          data: {
            ...loaded.data,
            blockHeight: BLOCK_HEIGHT + 20,
            operations: [incoming],
          } as unknown as AccountRaw,
        },
      ],
    });
    jest.restoreAllMocks();

    const { data } = (await getAccounts()).active[0];

    expect(data.operations).toEqual([incoming, ...operations]);
  });

  it("does not let a load remove the entries a save is writing", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });

    await Promise.all([
      getAccounts(),
      saveAccounts({
        active: [
          { data: makeAccount("acc-1"), version: 1 },
          { data: makeAccount("acc-2"), version: 1 },
        ],
      }),
      getAccounts(),
    ]);

    expect((await accountPrivateInfoStore.keys()).sort()).toEqual(["acc-1", "acc-2"]);
    expect((await getAccounts()).active[1].data).toEqual(makeAccount("acc-2"));
  });

  it("keeps the private data when the account write fails", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    const save = storage.save.bind(storage);
    // Only the write of the account records fails.
    jest
      .spyOn(storage, "save")
      .mockImplementation(((key: unknown, value?: unknown) =>
        Array.isArray(key) && key.some(([k]) => k === "accounts.active.acc-1")
          ? Promise.reject(new Error("io"))
          : save(key as string, value)) as typeof storage.save);

    await expect(
      saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] }),
    ).rejects.toThrow("io");

    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1"));
  });

  it("keeps the private data of an account whose removal could not be saved", async () => {
    await saveAccounts({
      active: [
        { data: makeAccount("acc-1"), version: 1 },
        { data: makeAccount("acc-2"), version: 1 },
      ],
    });
    jest.spyOn(storage, "delete").mockRejectedValueOnce(new Error("io"));

    await expect(
      saveAccounts({ active: [{ data: makeAccount("acc-2"), version: 1 }] }),
    ).rejects.toThrow("io");

    expect((await accountPrivateInfoStore.keys()).sort()).toEqual(["acc-1", "acc-2"]);

    // Its record is still there, so it is still the account it was.
    const { active } = await getAccounts();

    expect(active.find(({ data }) => data.id === "acc-1")?.data).toEqual(makeAccount("acc-1"));
    expect((await accountPrivateInfoStore.keys()).sort()).toEqual(["acc-1", "acc-2"]);
  });

  describe("while the private store cannot remove entries", () => {
    it("still saves the accounts", async () => {
      failNextRemovals();

      await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });

      expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1", false));
    });

    it("deletes on the next load the entry of an account removed meanwhile", async () => {
      await saveAccounts({
        active: [
          { data: makeAccount("acc-1"), version: 1 },
          { data: makeAccount("acc-2"), version: 1 },
        ],
      });
      failNextRemovals();

      await saveAccounts({ active: [{ data: makeAccount("acc-2"), version: 1 }] });
      expect((await accountPrivateInfoStore.keys()).sort()).toEqual(["acc-1", "acc-2"]);

      const { active } = await getAccounts();

      expect(active.map(({ data }) => data.id)).toEqual(["acc-2"]);
      expect(await accountPrivateInfoStore.keys()).toEqual(["acc-2"]);
    });

    it("retries the removal on a later load while it keeps failing", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      failNextRemovals(2);
      await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });

      // The entry is still readable, but no record claims it.
      expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1", false));
      expect(await accountPrivateInfoStore.keys()).toEqual(["acc-1"]);

      expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1", false));
      expect(await accountPrivateInfoStore.keys()).toEqual([]);
    });

    // A failed removal leaves the store as a write cut short before the removal does.
    it("does not give back the private info an account dropped meanwhile", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      failNextRemovals();

      await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });

      expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1", false));
      expect(await accountPrivateInfoStore.keys()).toEqual([]);
    });

    it("does not give the old private info to an account removed and added again meanwhile", async () => {
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      failNextRemovals(2);

      await saveAccounts({ active: [] });
      await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });

      expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1", false));
      expect(await accountPrivateInfoStore.keys()).toEqual([]);
    });

    it("keeps the private info an account is given again afterwards", async () => {
      const newerPrivateInfo = { ...privateInfo, syncState: { height: 43 } };
      await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
      failNextRemovals();
      await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });

      await saveAccounts({
        active: [
          {
            data: { ...makeAccount("acc-1"), privateInfo: newerPrivateInfo } as AccountRaw,
            version: 1,
          },
        ],
      });

      expect((await getAccounts()).active[0].data).toEqual({
        ...makeAccount("acc-1"),
        privateInfo: newerPrivateInfo,
      });
    });
  });

  it("deletes the leftover private entries once every account is removed", async () => {
    await accountPrivateInfoStore.set([["acc-1", privateInfo]]);

    expect(await getAccounts()).toEqual({ active: [] });
    expect(await accountPrivateInfoStore.keys()).toEqual([]);
  });

  it("deletes the private entry when the account no longer carries private info", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });

    await saveAccounts({ active: [{ data: makeAccount("acc-1", false), version: 1 }] });

    expect(await accountPrivateInfoStore.keys()).toEqual([]);
    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1", false));
  });

  it("only touches the private store for the accounts that changed", async () => {
    await saveAccounts({
      active: [
        { data: makeAccount("acc-1"), version: 1 },
        { data: makeAccount("acc-2"), version: 1 },
      ],
    });
    const setSpy = jest.spyOn(accountPrivateInfoStore, "set");
    const removeSpy = jest.spyOn(accountPrivateInfoStore, "remove");

    await saveAccounts(
      {
        active: [
          { data: makeAccount("acc-1"), version: 1 },
          { data: makeAccount("acc-2"), version: 1 },
        ],
      },
      { changed: ["acc-2"] },
    );

    expect(setSpy).toHaveBeenCalledWith([["acc-2", storedEntry()]]);
    expect(removeSpy).not.toHaveBeenCalledWith(expect.arrayContaining(["acc-1"]));
  });

  it("saves no record of an account whose private info cannot be written", async () => {
    jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

    await expect(
      saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] }),
    ).rejects.toThrow("unavailable");

    expect(await storage.get("accounts.active.acc-1")).toBeFalsy();
    expect(await plainStorageDump()).not.toContain("uview");
  });

  it("saves the other accounts, then reports the failure, when the private store cannot be written", async () => {
    const bitcoinAccount = { id: "btc-1", currencyId: "bitcoin", balance: "3" } as AccountRaw;
    jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

    await expect(
      saveAccounts({
        active: [
          { data: makeAccount("acc-1"), version: 1 },
          { data: bitcoinAccount, version: 1 },
        ],
      }),
    ).rejects.toThrow("unavailable");

    expect(await storage.get("accounts.active.btc-1")).toEqual({
      data: bitcoinAccount,
      version: 1,
    });
    expect(await plainStorageDump()).not.toContain("uview");
  });

  it("keeps the last record of an account whose private info cannot be written", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });
    const recordBefore = await storage.get("accounts.active.acc-1");
    jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

    await expect(
      saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 2 }] }),
    ).rejects.toThrow("unavailable");

    expect(await storage.get("accounts.active.acc-1")).toEqual(recordBefore);
    expect((await getAccounts()).active[0].data).toEqual(makeAccount("acc-1"));
  });
});
