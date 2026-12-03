import * as Keychain from "react-native-keychain";
import { createMMKV, deleteMMKV, existsMMKV } from "react-native-mmkv";
import { createAccountPrivateInfoStore } from "./accountPrivateInfoStore";
import { createEncryptionKey } from "./internals/encryptionKey";

// One in-memory file per id, as the native module keeps them.
jest.mock("react-native-mmkv", () => {
  const files = new Map<string, Map<string, string>>();
  return {
    createMMKV: jest.fn(({ id }: { id: string }) => {
      const store = files.get(id) ?? new Map<string, string>();
      files.set(id, store);
      return {
        getString: (key: string) => store.get(key),
        set: (key: string, value: string) => store.set(key, value),
        remove: (key: string) => store.delete(key),
        getAllKeys: () => [...store.keys()],
      };
    }),
    existsMMKV: jest.fn((id: string) => files.has(id)),
    deleteMMKV: jest.fn((id: string) => files.delete(id)),
  };
});

// One entry per service, in memory: a device whose keychain starts empty. Plain functions, as in the
// real module, so each test spies on them afresh. `__esModule` gives the store and the test the same
// module object, so a spy set here is the function the store calls.
jest.mock("react-native-keychain", () => {
  const entries = new Map<string, { username: string; password: string }>();
  return {
    __esModule: true,
    ACCESSIBLE: { AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: "AccessibleAfterFirstUnlockThisDeviceOnly" },
    STORAGE_TYPE: { AES_GCM_NO_AUTH: "KeystoreAESGCM_NoAuth" },
    async getGenericPassword({ service }: { service: string }) {
      const entry = entries.get(service);
      return entry ? { ...entry, service } : false;
    },
    async setGenericPassword(username: string, password: string, { service }: { service: string }) {
      entries.set(service, { username, password });
      return { service };
    },
    async resetGenericPassword({ service }: { service: string }) {
      return entries.delete(service);
    },
  };
});

const STORE_ID = "account-private-info";
const KEY_SERVICE = "llm.accountPrivateInfo.encryptionKey";
const privateInfo = { ufvk: "uview1fixture", history: [{ memo: "private memo" }] };

const wipeStore = async () => {
  await Keychain.resetGenericPassword({ service: KEY_SERVICE });
  deleteMMKV(STORE_ID);
};

describe("accountPrivateInfoStore", () => {
  beforeEach(async () => {
    await wipeStore();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("creates a 32 character key kept for this device only, and opens an AES-256 file with it", async () => {
    const setPassword = jest.spyOn(Keychain, "setGenericPassword");

    await createAccountPrivateInfoStore().get("account-1");

    expect(setPassword).toHaveBeenCalledTimes(1);
    const [, key, options] = setPassword.mock.calls[0];
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(options).toEqual(
      expect.objectContaining({
        accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
        service: KEY_SERVICE,
      }),
    );
    expect(createMMKV).toHaveBeenCalledWith({
      id: STORE_ID,
      encryptionKey: key,
      encryptionType: "AES-256",
    });
  });

  it("generates a different key for each device", async () => {
    const first = await createEncryptionKey();
    const second = await createEncryptionKey();

    expect(first).not.toEqual(second);
  });

  it("reuses the stored key on the next launch", async () => {
    await createAccountPrivateInfoStore().set([["account-1", privateInfo]]);
    const setPassword = jest.spyOn(Keychain, "setGenericPassword");

    const nextLaunch = createAccountPrivateInfoStore();

    expect(await nextLaunch.get("account-1")).toEqual(privateInfo);
    expect(setPassword).not.toHaveBeenCalled();
  });

  it("deletes a file whose key is gone, and starts empty with a new key", async () => {
    await createAccountPrivateInfoStore().set([["account-1", privateInfo]]);
    await Keychain.resetGenericPassword({ service: KEY_SERVICE });

    const restored = createAccountPrivateInfoStore();

    expect(await restored.get("account-1")).toBeUndefined();
    expect(deleteMMKV).toHaveBeenCalledWith(STORE_ID);
    expect(existsMMKV(STORE_ID)).toBe(true);
    expect(await Keychain.getGenericPassword({ service: KEY_SERVICE })).toBeTruthy();
  });

  it("keeps the file and creates no key when the keychain cannot be read", async () => {
    await createAccountPrivateInfoStore().set([["account-1", privateInfo]]);
    jest.clearAllMocks();
    jest.spyOn(Keychain, "getGenericPassword").mockRejectedValueOnce(new Error("keychain locked"));
    const setPassword = jest.spyOn(Keychain, "setGenericPassword");

    const failingLaunch = createAccountPrivateInfoStore();

    expect(await failingLaunch.get("account-1")).toBeUndefined();
    expect(deleteMMKV).not.toHaveBeenCalled();
    expect(setPassword).not.toHaveBeenCalled();

    const nextLaunch = createAccountPrivateInfoStore();
    expect(await nextLaunch.get("account-1")).toEqual(privateInfo);
  });

  it("refuses to write or remove while the keychain cannot be read", async () => {
    await createAccountPrivateInfoStore().set([["account-1", privateInfo]]);
    jest.spyOn(Keychain, "getGenericPassword").mockRejectedValueOnce(new Error("keychain locked"));
    const failingLaunch = createAccountPrivateInfoStore();

    await expect(failingLaunch.set([["account-1", {}]])).rejects.toThrow("unavailable");
    await expect(failingLaunch.remove(["account-1"])).rejects.toThrow("unavailable");
    expect(await failingLaunch.keys()).toEqual([]);

    expect(await createAccountPrivateInfoStore().get("account-1")).toEqual(privateInfo);
  });

  it("is available once its key can be read or created", async () => {
    expect(await createAccountPrivateInfoStore().isAvailable()).toBe(true);
  });

  it("is unavailable for the session when the keychain cannot be read", async () => {
    jest.spyOn(Keychain, "getGenericPassword").mockRejectedValueOnce(new Error("keychain locked"));
    const store = createAccountPrivateInfoStore();

    expect(await store.isAvailable()).toBe(false);
    expect(await store.isAvailable()).toBe(false);
  });

  it("round-trips a JSON value, lists the keys and removes entries", async () => {
    const store = createAccountPrivateInfoStore();

    await store.set([
      ["account-1", privateInfo],
      ["account-2", { ufvk: "uview1other" }],
    ]);
    expect(await store.get("account-1")).toEqual(privateInfo);
    expect((await store.keys()).sort()).toEqual(["account-1", "account-2"]);

    await store.remove(["account-1"]);
    expect(await store.get("account-1")).toBeUndefined();
    expect(await store.keys()).toEqual(["account-2"]);
  });

  it("throws when the keychain refuses to store the key", async () => {
    jest.spyOn(Keychain, "setGenericPassword").mockResolvedValueOnce(false);

    await expect(createEncryptionKey()).rejects.toThrow("refused");
  });

  it("is unavailable when the keychain refuses to store the key", async () => {
    jest.spyOn(Keychain, "setGenericPassword").mockResolvedValueOnce(false);
    const store = createAccountPrivateInfoStore();

    expect(await store.get("account-1")).toBeUndefined();
    await expect(store.set([["account-1", privateInfo]])).rejects.toThrow("unavailable");
  });
});
