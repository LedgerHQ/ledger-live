import type { PersistedCAL } from "@domain/api-currency-token";
import storage from "LLM/storage";
import type { AccountRaw } from "@ledgerhq/types-live";
import AsyncStorage from "@react-native-async-storage/async-storage";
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

describe("account private info", () => {
  const VIEWING_KEY = "uview1testfixture0123456789";
  const MEMO = "memo that must stay private";
  const privateInfo = {
    ufvk: VIEWING_KEY,
    transactions: [{ hash: "tx-1", memo: MEMO }],
    syncState: { height: 42 },
  };
  const makeAccount = (id: string, withPrivateInfo = true) =>
    ({
      id,
      balance: "1",
      ...(withPrivateInfo ? { privateInfo } : {}),
    }) as AccountRaw;
  beforeEach(async () => {
    await storage.delete(await storage.keys());
    await wipePrivateStore();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps private info out of plain storage", async () => {
    await saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] });

    const record = (await storage.get("accounts.active.acc-1")) as
      | { data: Record<string, unknown> }
      | undefined;
    expect(record?.data).not.toHaveProperty("privateInfo");
    const dump = await plainStorageDump();
    expect(dump).toContain("acc-1");
    expect(dump).not.toContain("uview");
    expect(dump).not.toContain(MEMO);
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

  it("moves a legacy plain copy to the private store", async () => {
    await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);

    const { active } = await getAccounts();

    expect(active[0].data).toEqual(makeAccount("acc-1"));
    const record = (await storage.get("accounts.active.acc-1")) as
      | { data: Record<string, unknown> }
      | undefined;
    expect(record?.data).not.toHaveProperty("privateInfo");
    expect(await accountPrivateInfoStore.get("acc-1")).toEqual(privateInfo);
    expect(await plainStorageDump()).not.toContain("uview");
  });

  it("prefers the private store when a crash left both a plain copy and a private entry", async () => {
    const newerPrivateInfo = { ...privateInfo, syncState: { height: 43 } };
    await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
    await accountPrivateInfoStore.set([["acc-1", newerPrivateInfo]]);

    const { active } = await getAccounts();

    expect(active[0].data).toEqual({ ...makeAccount("acc-1"), privateInfo: newerPrivateInfo });
    expect(await plainStorageDump()).not.toContain("uview");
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
      });
      expect(await rawAsyncStorageDump()).not.toContain("uview");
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

    it("leaves an AsyncStorage copy without private info as it is", async () => {
      const olderCopy = { data: makeAccount("acc-1", false), version: 1 };
      await storage.save([["accounts.active.acc-1", { data: makeAccount("acc-1"), version: 1 }]]);
      await asyncStorageWrapper.save([["accounts.active.acc-1", olderCopy]]);
      const saveSpy = jest.spyOn(asyncStorageWrapper, "save");

      await getAccounts();

      expect(saveSpy).not.toHaveBeenCalled();
      expect(await asyncStorageWrapper.get("accounts.active.acc-1")).toEqual(olderCopy);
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

    expect(setSpy).toHaveBeenCalledWith([["acc-2", privateInfo]]);
    expect(removeSpy).not.toHaveBeenCalledWith(expect.arrayContaining(["acc-1"]));
  });

  it("throws before saving any record when the private store cannot be written", async () => {
    jest.spyOn(accountPrivateInfoStore, "set").mockRejectedValueOnce(new Error("unavailable"));

    await expect(
      saveAccounts({ active: [{ data: makeAccount("acc-1"), version: 1 }] }),
    ).rejects.toThrow("unavailable");

    expect(await storage.get("accounts.active.acc-1")).toBeFalsy();
    expect(await plainStorageDump()).not.toContain("uview");
  });
});
