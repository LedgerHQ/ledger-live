import { track } from "@shared/analytics";
import { rejectWithError } from "LLM/utils/rejectWithError";
import type { Storage } from "./types";
import mmkvStorageWrapper from "./mmkvStorageWrapper";

/** Singleton reference to the global application storage object. */
export default createStorage();

/** Creates the global application storage object, an asynchronous facade over MMKV. */
export function createStorage(): Storage {
  return {
    keys: () => run({ op: "keys" }, () => mmkvStorageWrapper.keys()),
    get: <T>(key: string | string[]) =>
      run({ op: "get", ...keyLogData(key) }, () => mmkvStorageWrapper.get<T>(key)),
    getString: key => run({ op: "getString", key }, () => mmkvStorageWrapper.getString(key)),
    save: (key, value) =>
      run({ op: "save", ...keyLogData(key) }, () => mmkvStorageWrapper.save(key, value)),
    saveString: (key, value) =>
      run({ op: "saveString", key }, () => mmkvStorageWrapper.saveString(key, value)),
    update: (key, value) => run({ op: "update", key }, () => mmkvStorageWrapper.update(key, value)),
    delete: key => run({ op: "delete", ...keyLogData(key) }, () => mmkvStorageWrapper.delete(key)),
    deleteAll: () => run({ op: "deleteAll" }, () => mmkvStorageWrapper.deleteAll()),
    push: (key, value) => run({ op: "push", key }, () => mmkvStorageWrapper.push(key, value)),
    stringify: () => run({ op: "stringify" }, () => mmkvStorageWrapper.stringify()),
  } satisfies Storage;
}

async function run<T>(extraData: Record<string, unknown>, operation: () => T | Promise<T>) {
  try {
    return await operation();
  } catch (e) {
    trackParseError(e);
    return rejectWithError({ e, extraData });
  }
}

/** Bulk operations log only a count, because account keys hold the xpub or the address. */
function keyLogData(key: string | unknown[]): { key: string } | { keyCount: number } {
  return typeof key === "string" ? { key } : { keyCount: key.length };
}

function trackParseError(error: unknown): void {
  if (!(error instanceof SyntaxError)) return;
  track("StorageError", { error: error.name, stackTrace: error.stack || "" });
}
