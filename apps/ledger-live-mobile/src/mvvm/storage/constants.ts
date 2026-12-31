import type { StorageType } from "./types";

/** Constants for {@link StorageType}. */
export const STORAGE_TYPE = {
  MMKV: "MMKV",
  ASYNC_STORAGE: "AsyncStorage",
} as const satisfies Record<string, StorageType>;

/** Tronify rent holds: kept in MMKV only, whatever backend the storage migration selects. */
export const SPONSORED_RENTS_KEY = "sponsoredRents";
