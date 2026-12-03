import {
  ACCESSIBLE,
  STORAGE_TYPE,
  getGenericPassword,
  setGenericPassword,
  type SetOptions,
} from "react-native-keychain";

const KEYCHAIN_SERVICE = "llm.accountPrivateInfo.encryptionKey";
const KEYCHAIN_USERNAME = "accountPrivateInfo";
const KEY_BYTES = 16;

/** The key must be readable by a sync running while the screen is locked, and never leave the device. */
const writeOptions: SetOptions = {
  accessible: ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  storage: STORAGE_TYPE.AES_GCM_NO_AUTH,
  service: KEYCHAIN_SERVICE,
};

/** Resolves `null` when there is no entry. Rejects when the keychain cannot be read. */
export async function readEncryptionKey(): Promise<string | null> {
  const entry = await getGenericPassword({ service: KEYCHAIN_SERVICE });
  return entry ? entry.password : null;
}

export async function createEncryptionKey(): Promise<string> {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const key = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  const stored = await setGenericPassword(KEYCHAIN_USERNAME, key, writeOptions);
  if (!stored) {
    throw new Error(`The keychain refused to store ${KEYCHAIN_SERVICE}`);
  }
  return key;
}
