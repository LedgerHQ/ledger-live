import { createMMKV, type MMKV } from "react-native-mmkv";
import { log } from "@ledgerhq/logs";
import { createEncryptionKey, readEncryptionKey } from "./internals/encryptionKey";
import { storeLocation } from "./internals/storeLocation";

const STORE_ID = "account-private-info";

export type AccountPrivateInfoStore = {
  /** Whether the encrypted file can be opened. It is decided once, on first use, for the session. */
  isAvailable(): Promise<boolean>;
  /** Resolves `undefined` when the account has no readable entry or the store is unavailable. */
  get(accountId: string): Promise<unknown>;
  /** Rejects when the store is unavailable, so a caller never falls back to plain storage. */
  set(entries: [accountId: string, privateInfo: unknown][]): Promise<void>;
  /** Rejects when the store is unavailable, so the caller knows the entries are still there. */
  remove(accountIds: string[]): Promise<void>;
  keys(): Promise<string[]>;
};

/**
 * Opens the encrypted file, or resolves `null` when it cannot be opened. A keychain read that fails
 * leaves the file untouched: only a missing entry proves the file can no longer be decrypted.
 */
async function open(): Promise<MMKV | null> {
  try {
    const storedKey = await readEncryptionKey();
    const location = await storeLocation(STORE_ID, { emptied: storedKey === null });
    const key = storedKey ?? (await createEncryptionKey());
    return createMMKV({ id: STORE_ID, encryptionKey: key, encryptionType: "AES-256", ...location });
  } catch (error) {
    log("db", "account private info store unavailable", { error: String(error) });
    return null;
  }
}

export function createAccountPrivateInfoStore(): AccountPrivateInfoStore {
  let opened: Promise<MMKV | null> | undefined;
  const getInstance = () => (opened ??= open());

  return {
    async isAvailable() {
      return (await getInstance()) !== null;
    },

    async get(accountId) {
      const raw = (await getInstance())?.getString(accountId);
      if (raw === undefined) return undefined;
      try {
        return JSON.parse(raw);
      } catch {
        log("db", "account private info entry unreadable", { accountId });
        return undefined;
      }
    },

    async set(entries) {
      const instance = await getInstance();
      if (!instance) throw new Error("The account private info store is unavailable");
      for (const [accountId, privateInfo] of entries) {
        instance.set(accountId, JSON.stringify(privateInfo));
      }
    },

    async remove(accountIds) {
      const instance = await getInstance();
      if (!instance) throw new Error("The account private info store is unavailable");
      for (const accountId of accountIds) {
        instance.remove(accountId);
      }
    },

    async keys() {
      return (await getInstance())?.getAllKeys() ?? [];
    },
  };
}

export const accountPrivateInfoStore = createAccountPrivateInfoStore();
