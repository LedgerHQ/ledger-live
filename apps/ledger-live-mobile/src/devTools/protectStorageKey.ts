import type { StorageAdapter, SyncStorage } from "@rozenite/storage-plugin";

/**
 * The plugin's blacklist hides a key from listing and reads only: its writes, deletes and purge
 * still reach the storage. This keeps `key` out of all three, and purge never removes it.
 */
export function protectStorageKey(adapter: StorageAdapter, key: string): StorageAdapter {
  return {
    ...adapter,
    storages: adapter.storages.map(node =>
      node.storage.kind === "sync" ? { ...node, storage: protect(node.storage, key) } : node,
    ),
  };
}

function protect(storage: SyncStorage, key: string): SyncStorage {
  const refuse = () => {
    throw new Error(`The DevTools cannot change "${key}"`);
  };
  return {
    ...storage,
    set: entry => (entry.key === key ? refuse() : storage.set(entry)),
    delete: deleted => (deleted === key ? refuse() : storage.delete(deleted)),
    clear: () => {
      for (const stored of storage.getAllKeys()) {
        if (stored !== key) storage.delete(stored);
      }
    },
  };
}
