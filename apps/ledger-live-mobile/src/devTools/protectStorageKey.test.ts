import type { StorageAdapter, StorageEntry, SyncStorage } from "@rozenite/storage-plugin";
import { protectStorageKey } from "./protectStorageKey";

const KEY = "agentIntentIdentity";

function syncStorage(
  initial: Record<string, string>,
): SyncStorage & { values: Map<string, string> } {
  const values = new Map(Object.entries(initial));
  return {
    values,
    kind: "sync",
    getAllKeys: () => [...values.keys()],
    get: key => {
      const value = values.get(key);
      return value === undefined ? undefined : { key, type: "string", value };
    },
    set: (entry: StorageEntry) => {
      values.set(entry.key, String(entry.value));
    },
    delete: key => {
      values.delete(key);
    },
    clear: () => values.clear(),
  };
}

function adapterOf(storage: SyncStorage): StorageAdapter {
  return {
    id: "mmkv",
    name: "MMKV",
    storages: [
      { id: "default", name: "default", storage, capabilities: { supportedTypes: ["string"] } },
    ],
  };
}

function protectedStorage(storage: SyncStorage): SyncStorage {
  const node = protectStorageKey(adapterOf(storage), KEY).storages[0];
  if (node?.storage.kind !== "sync") throw new Error("expected a sync storage");
  return node.storage;
}

describe("protectStorageKey", () => {
  it("should purge every key but the protected one", () => {
    const storage = syncStorage({ [KEY]: "identity", settings: "{}", accounts: "[]" });

    protectedStorage(storage).clear();

    expect([...storage.values.entries()]).toEqual([[KEY, "identity"]]);
  });

  it("should refuse to write or delete the protected key and keep its value", () => {
    const storage = syncStorage({ [KEY]: "identity" });
    const view = protectedStorage(storage);

    expect(() => view.set({ key: KEY, type: "string", value: "overwritten" })).toThrow(
      "cannot change",
    );
    expect(() => view.delete(KEY)).toThrow("cannot change");

    expect(storage.values.get(KEY)).toBe("identity");
  });

  it("should let the other keys be written and deleted", () => {
    const storage = syncStorage({ settings: "{}" });
    const view = protectedStorage(storage);

    view.set({ key: "theme", type: "string", value: "dark" });
    view.delete("settings");

    expect([...storage.values.entries()]).toEqual([["theme", "dark"]]);
  });

  it("should leave an async storage as it is", () => {
    const asyncNode = {
      id: "async",
      name: "async",
      capabilities: { supportedTypes: ["string" as const] },
      storage: {
        kind: "async" as const,
        getAllKeys: async () => [],
        get: async () => undefined,
        set: async () => undefined,
        delete: async () => undefined,
        clear: async () => undefined,
      },
    };

    const adapter = protectStorageKey({ id: "a", name: "a", storages: [asyncNode] }, KEY);

    expect(adapter.storages[0]).toBe(asyncNode);
  });
});
