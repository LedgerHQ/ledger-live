import {
  createMemoryHistoryStore,
  createMemoryStateStore,
  type HistoryStore,
  type JsonValue,
  type StateStore,
} from "@ledgerhq/account-module-framework";

export type AccountStores<S extends JsonValue = JsonValue> = {
  state: StateStore<S>;
  history: HistoryStore;
};

export type AccountStoresOf = (accountUUID: string) => AccountStores;

export function createMemoryAccountStores(): AccountStoresOf {
  const storesByAccount = new Map<string, AccountStores>();
  return accountUUID => {
    let stores = storesByAccount.get(accountUUID);
    if (!stores) {
      stores = { state: createMemoryStateStore(), history: createMemoryHistoryStore() };
      storesByAccount.set(accountUUID, stores);
    }
    return stores;
  };
}
