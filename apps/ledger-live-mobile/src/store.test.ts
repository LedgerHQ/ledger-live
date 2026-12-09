import storage from "LLM/storage";
import { liveAppStorageKey } from "@ledgerhq/live-common/wallet-api/storageKey";
import {
  LEGACY_VALUES_MIGRATED_KEY,
  getStoreValue,
  migrateLegacyLiveAppValues,
  setStoreValue,
} from "./store";

jest.mock("LLM/storage", () => ({
  __esModule: true,
  default: { get: jest.fn(), save: jest.fn() },
}));

const store = storage as unknown as { get: jest.Mock; save: jest.Mock };
let persisted: Map<string, unknown>;

beforeEach(() => {
  jest.clearAllMocks();
  persisted = new Map<string, unknown>([
    ["foo-bar-baz", "written by foo-bar"],
    ["protect-prod-STATE", "written before"],
    ["liveapp:planted:k-v", "written by liveapp:planted:k"],
  ]);
  store.get.mockImplementation(async (key: string) => persisted.get(key));
  store.save.mockImplementation(async (key: string, value: unknown) => {
    persisted.set(key, value);
  });
});

describe("Live App store", () => {
  it("persists a value under a key that keeps its store apart", async () => {
    await setStoreValue("layout.size", "large", "my-app");

    expect(store.save).toHaveBeenCalledWith("liveapp:my%2Dapp:layout%2Esize", "large");
    await expect(getStoreValue("layout.size", "my-app")).resolves.toBe("large");
  });

  it("does not let a store read a value another store wrote", async () => {
    await setStoreValue("bar-baz", "written by foo", "foo");
    await setStoreValue("baz", "written by foo-bar", "foo-bar");

    await expect(getStoreValue("bar-baz", "foo")).resolves.toBe("written by foo");
    await expect(getStoreValue("baz", "foo-bar")).resolves.toBe("written by foo-bar");
  });

  it("does not read a value written before the key change", async () => {
    await expect(getStoreValue("bar-baz", "foo")).resolves.toBeUndefined();
    await expect(getStoreValue("baz", "foo-bar")).resolves.toBeUndefined();
    await expect(getStoreValue("STATE", "protect-prod")).resolves.toBeUndefined();
  });

  it("does not read or overwrite a legacy key shaped like the current key format", async () => {
    await expect(getStoreValue("k-v", "planted")).resolves.toBeUndefined();

    await setStoreValue("k-v", "mine", "planted");

    expect(persisted.get("liveapp:planted:k-v")).toBe("written by liveapp:planted:k");
    await expect(getStoreValue("k-v", "planted")).resolves.toBe("mine");
  });

  it("leaves values written before the key change in place", async () => {
    await setStoreValue("bar-baz", "written by foo", "foo");

    expect(persisted.get("foo-bar-baz")).toBe("written by foo-bar");
  });

  it("returns undefined for an emptied value", async () => {
    await setStoreValue("STATE", "", "my-app");

    await expect(getStoreValue("STATE", "my-app")).resolves.toBeUndefined();
  });

  it("returns undefined when nothing is stored", async () => {
    await expect(getStoreValue("missing", "my-app")).resolves.toBeUndefined();
  });
});

describe("migrateLegacyLiveAppValues", () => {
  const subscriptionKey = liveAppStorageKey("protect-prod", "SUBSCRIPTION_STATE");

  it("moves the Recover legacy values to their current keys", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    persisted.set("protect-prod-DISPLAY_BANNER", "false");

    await migrateLegacyLiveAppValues();

    await expect(getStoreValue("SUBSCRIPTION_STATE", "protect-prod")).resolves.toBe("BACKUP_DONE");
    await expect(getStoreValue("DISPLAY_BANNER", "protect-prod")).resolves.toBe("false");
  });

  it("keeps a value written under the current key since the upgrade", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    persisted.set(subscriptionKey, "NO_SUBSCRIPTION");

    await migrateLegacyLiveAppValues();

    expect(persisted.get(subscriptionKey)).toBe("NO_SUBSCRIPTION");
  });

  it("moves a value whose current key reads back as null", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    persisted.set(subscriptionKey, null);

    await migrateLegacyLiveAppValues();

    expect(persisted.get(subscriptionKey)).toBe("BACKUP_DONE");
  });

  it("still moves the readable values when another key cannot be read", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    const read = store.get.getMockImplementation()!;
    store.get.mockImplementation(async (key: string) => {
      if (key === "protect-staging-SUBSCRIPTION_STATE") throw new SyntaxError("Unexpected token");
      return read(key);
    });

    await migrateLegacyLiveAppValues();

    expect(persisted.get(subscriptionKey)).toBe("BACKUP_DONE");
  });

  it("leaves a value behind when its current key cannot be read", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    const read = store.get.getMockImplementation()!;
    store.get.mockImplementation(async (key: string) => {
      if (key === subscriptionKey) throw new SyntaxError("Unexpected token");
      return read(key);
    });

    await migrateLegacyLiveAppValues();

    expect(store.save.mock.calls).toEqual([[LEGACY_VALUES_MIGRATED_KEY, true]]);
  });

  it("leaves a forged Recover state and other Live Apps' values behind", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "FORGED");

    await migrateLegacyLiveAppValues();

    expect(store.save.mock.calls).toEqual([[LEGACY_VALUES_MIGRATED_KEY, true]]);
  });

  it("marks the migration done, and reads nothing at the next launch", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    await migrateLegacyLiveAppValues();
    expect(persisted.get(LEGACY_VALUES_MIGRATED_KEY)).toBe(true);

    persisted.set("protect-preprod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    store.get.mockClear();
    store.save.mockClear();
    await migrateLegacyLiveAppValues();

    expect(store.get.mock.calls).toEqual([[LEGACY_VALUES_MIGRATED_KEY]]);
    expect(store.save).not.toHaveBeenCalled();
  });

  it("marks the migration done even when a key cannot be read, so it is not read again", async () => {
    const read = store.get.getMockImplementation()!;
    store.get.mockImplementation(async (key: string) => {
      if (key === "protect-staging-SUBSCRIPTION_STATE") throw new SyntaxError("Unexpected token");
      return read(key);
    });

    await migrateLegacyLiveAppValues();

    expect(persisted.get(LEGACY_VALUES_MIGRATED_KEY)).toBe(true);
  });

  it("skips malformed JSON when the storage rethrows the parse error as a plain Error", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    const read = store.get.getMockImplementation()!;
    store.get.mockImplementation(async (key: string) => {
      if (key === "protect-staging-SUBSCRIPTION_STATE") {
        throw Object.assign(new Error("Unexpected token"), { name: "SyntaxError" });
      }
      return read(key);
    });

    await migrateLegacyLiveAppValues();

    expect(persisted.get(subscriptionKey)).toBe("BACKUP_DONE");
    expect(persisted.get(LEGACY_VALUES_MIGRATED_KEY)).toBe(true);
  });

  it("fails without marking the migration done when a read fails for another reason", async () => {
    persisted.set("protect-prod-SUBSCRIPTION_STATE", "BACKUP_DONE");
    const read = store.get.getMockImplementation()!;
    store.get.mockImplementation(async (key: string) => {
      if (key === subscriptionKey) throw new Error("storage not ready");
      return read(key);
    });

    await expect(migrateLegacyLiveAppValues()).rejects.toThrow("storage not ready");

    expect(persisted.has(LEGACY_VALUES_MIGRATED_KEY)).toBe(false);
    expect(store.save).not.toHaveBeenCalled();
  });
});
