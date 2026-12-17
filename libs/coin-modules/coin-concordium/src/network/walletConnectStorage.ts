import { safeJsonParse, safeJsonStringify } from "@walletconnect/safe-json";
import type { CoreTypes } from "@walletconnect/types";

export type WalletConnectStorage = NonNullable<CoreTypes.Options["storage"]>;

/** A synchronous string store, such as a react-native-mmkv instance. */
export type StringKeyValueStore = {
  getAllKeys(): string[];
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): unknown;
};

/** Serializes like the default `@walletconnect/keyvaluestorage`, bigints included. */
export function createWalletConnectStorage(store: StringKeyValueStore): WalletConnectStorage {
  const read = (key: string) => {
    const raw = store.getString(key);
    return raw === undefined ? undefined : safeJsonParse(raw);
  };

  return {
    getKeys: async () => store.getAllKeys(),
    getEntries: async () => store.getAllKeys().map(key => [key, read(key)]),
    getItem: async (key: string) => read(key),
    setItem: async (key: string, value: unknown) => store.set(key, safeJsonStringify(value)),
    removeItem: async (key: string) => {
      store.remove(key);
    },
  };
}
