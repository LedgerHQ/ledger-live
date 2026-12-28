import { log } from "@ledgerhq/logs";
import path from "path";
import cloneDeep from "lodash/cloneDeep";
import get from "lodash/get";
import set from "lodash/set";
import pick from "lodash/pick";
import fs from "fs/promises";
import { getEnv } from "@shared/env";
import { NoDBPathGiven, DBWrongPassword } from "../../errors";
import { keyRingPersistedInitialState } from "@features/platform-key-ring/persistence";
import {
  exportWalletState,
  initialState as walletInitialState,
} from "~/renderer/reducers/wallet.core";
import { initialAvatarState } from "@domain/entity-avatar";
import { contactsInitialState } from "@domain/entity-contact";
import { LARGE_SCREEN_UPSELL_MODAL } from "@features/flow-large-screen-upsell";
import { encryptData, decryptData } from "~/main/db/crypto";
import { readFile, writeFile } from "~/main/db/fsHelper";
import { flushInRounds } from "~/helpers/flushInRounds";

const debounce = <T, R>(fn: (...args: T[]) => Promise<R>, ms: number) => {
  let timeout: NodeJS.Timeout | undefined;
  let pendingArgs: T[] = [];
  let resolveRefs: Array<(value: R | PromiseLike<R>) => void> = [];
  let rejectRefs: Array<(error: unknown) => void> = [];
  let inFlight: Promise<void> = Promise.resolve();
  const run = () => {
    timeout = undefined;
    const args = pendingArgs;
    const resolves = resolveRefs;
    const rejects = rejectRefs;
    resolveRefs = [];
    rejectRefs = [];
    inFlight = inFlight.then(async () => {
      try {
        const res = await fn(...args);
        resolves.forEach(r => r(res));
      } catch (err) {
        rejects.forEach(r => r(err));
      }
    });
  };
  const debounced = (...args: T[]) => {
    const promise: Promise<R> = new Promise((resolve, reject) => {
      resolveRefs.push(resolve);
      rejectRefs.push(reject);
    });
    if (timeout) {
      clearTimeout(timeout);
    }
    pendingArgs = args;
    timeout = setTimeout(run, ms);
    return promise;
  };
  debounced.flush = () => {
    if (timeout) {
      clearTimeout(timeout);
      run();
    }
    return inFlight;
  };
  debounced.pending = () => timeout !== undefined;
  debounced.inFlight = () => inFlight;
  return debounced;
};

let DBPath: string | null = null;
let memoryNamespaces: Record<string, Record<string, unknown> | null | undefined> = {};
let encryptionKeys: Record<string, Record<string, string> | null | undefined> = {};
const DEBOUNCE_MS =
  process.env.NODE_ENV === "test" || getEnv("PLAYWRIGHT_RUN") || getEnv("MOCK") ? 16 : 500;
const saveAndLog = (ns: string) =>
  saveToDisk(ns).catch(error => {
    console.error(`[db] ${ns}.json save failed`, error);
    throw error;
  });
const createSaver = () => debounce(saveAndLog, DEBOUNCE_MS);
const saversByNamespace = new Map<string, ReturnType<typeof createSaver>>();

function save(ns: string) {
  let saveNamespace = saversByNamespace.get(ns);
  if (!saveNamespace) {
    saveNamespace = createSaver();
    saversByNamespace.set(ns, saveNamespace);
  }
  return saveNamespace(ns);
}

/** Writes `ns` now, after any save in flight; resolves once it is on disk and rejects when it fails. */
function saveNow(ns: string): Promise<void> {
  const saved = save(ns);
  void saversByNamespace.get(ns)?.flush();
  return saved;
}

/**
 * Write the pending saves of all namespaces now, before the app quits.
 */
function flush(): Promise<void> {
  return flushInRounds(flushSavers);
}

async function flushSavers(): Promise<boolean> {
  await Promise.allSettled(settingKeys);
  const savers = Array.from(saversByNamespace.values());
  const writes = savers.map(saver => saver.flush());
  await Promise.all(writes);
  return (
    settingKeys.size > 0 ||
    saversByNamespace.size !== savers.length ||
    savers.some((saver, i) => saver.pending() || saver.inFlight() !== writes[i])
  );
}

// Track which keyPaths triggered saves for each namespace
const saveTriggers: Map<string, Set<string>> = new Map();

/** Allow list for app namespace: only these + keepLegacy keys are loaded and can be persisted. */
const APP_NAMESPACE_ALLOWED_KEY_PATHS: ReadonlySet<string> = new Set([
  "accounts",
  "accountAnalyticsIntroduction",
  "countervalues",
  "postOnboarding",
  "settings",
  "trustchain",
  "agentIntentIdentity",
  "wallet",
  "market",
  "marketBanner",
  "predictions",
  LARGE_SCREEN_UPSELL_MODAL,
  "payCard",
  "receiveVerifyHint",
  "knownDevices",
  "cryptoAssets",
  "identities",
  "lldDatadog",
  "featureFlags",
  "coinConfigOverrides",
  "discover",
  "ptx",
  "history",
  "sponsoredRents",
  "sponsoredRentsApart",
  "sponsoredRentsInUse",
  "PLAYWRIGHT_RUN", // e2e fixtures: localStorage seed (e.g. acceptedTermsVersion) and env overrides
]);

/** Legacy keys we keep in memory and on disk until their replacement is written. */
const APP_NAMESPACE_KEEP_LEGACY: Record<string, { replacedBy: string }> = {
  user: { replacedBy: "identities" },
};

/** Top-level keys kept on load (`pick`) and accepted by `setKey` (allowed + legacy). */
const APP_NAMESPACE_TOP_LEVEL_KEYS: readonly string[] = [
  ...APP_NAMESPACE_ALLOWED_KEY_PATHS,
  ...Object.keys(APP_NAMESPACE_KEEP_LEGACY),
];
const APP_NAMESPACE_SETTABLE_TOP_KEYS: ReadonlySet<string> = new Set(APP_NAMESPACE_TOP_LEVEL_KEYS);

const topKeyOf = (keyPath: string) => keyPath.split(".")[0] ?? keyPath;

function assertAppNamespaceSetKeyAllowed(keyPath: string): void {
  const top = topKeyOf(keyPath);
  if (!APP_NAMESPACE_SETTABLE_TOP_KEYS.has(top)) {
    throw new Error(
      `[db] setKey("app", …): unknown key path "${keyPath}" (top-level "${top}"). ` +
        `Add it to APP_NAMESPACE_ALLOWED_KEY_PATHS (and renderer DatabaseValues when applicable).`,
    );
  }
}

/** The read in progress of each namespace file: a later read would replace the values set since. */
const loadingNamespaces = new Map<string, Promise<unknown>>();

/**
 * Reset memory state, db path, encryption keys, transforms..
 */
function init(_DBPath: string) {
  DBPath = _DBPath;
  memoryNamespaces = {};
  encryptionKeys = {};
  unreadablePaths = new Set();
  saveTriggers.clear();
  loadingNamespaces.clear();
}

/**
 * Load a namespace, using <file>.json
 * For app: keep only allowed + keepLegacy keys (unknown keys are dropped).
 */
async function load(ns: string): Promise<unknown> {
  try {
    if (!DBPath) throw new NoDBPathGiven();
    const filePath = path.resolve(DBPath, `${ns}.json`);
    const fileContent = await readFile(filePath);
    const { data } = JSON.parse(fileContent.toString());
    const dataObj = data as Record<string, unknown>;

    if (ns === "app") {
      memoryNamespaces[ns] = pick(dataObj, APP_NAMESPACE_TOP_LEVEL_KEYS) as Record<string, unknown>;
    } else {
      memoryNamespaces[ns] = dataObj;
    }
  } catch (err) {
    if ((err as { code?: string })?.code === "ENOENT") {
      // A concurrent read of the missing file can end first and already hold a setKey value.
      memoryNamespaces[ns] ??= {};
      // The debounce or db.flush() writes the new file; saveAndLog logs a failed save.
      save(ns).catch(() => undefined);
    } else {
      console.error(err);
      throw err;
    }
  }
  return memoryNamespaces[ns];
}
async function ensureNSLoaded(ns: string) {
  if (memoryNamespaces[ns]) return;
  let loading = loadingNamespaces.get(ns);
  if (!loading) {
    const read = load(ns).finally(() => {
      if (loadingNamespaces.get(ns) === read) loadingNamespaces.delete(ns);
    });
    loading = read;
    loadingNamespaces.set(ns, read);
  }
  await loading;
}

let reloading: Promise<void> = Promise.resolve();

/**
 * In the event of a user refreshing the app we need to reload the data
 * to ensure the lock/unlock detection is still valid.
 */
async function reload() {
  // A pending save would write the values of the previous session after the reload.
  reloading = flush().then(() => {
    if (DBPath) init(DBPath);
  });
  await reloading;
}

/**
 * The memory holds the decrypted data of the previous session until a reload or a reset ends.
 * The saves do not wait for it, so the reload flush and the reset can end.
 */
function waitForReload(): Promise<void> {
  return reloading;
}

/**
 * define all db paths where we need encryption
 */
const encryptedDataPaths = [
  ["app", "accounts"],
  ["app", "trustchain"],
  ["app", "agentIntentIdentity"],
  ["app", "wallet"],
  ["app", "sponsoredRents"],
  ["app", "sponsoredRentsApart"],
] as const;

type EncryptedAppKeyPath = (typeof encryptedDataPaths)[number][1];

/** A failure to decrypt them alone keeps their ciphertext and does not fail the unlock. */
const OPTIONAL_ENCRYPTED_PATHS: ReadonlySet<EncryptedAppKeyPath> = new Set([
  "agentIntentIdentity",
  "sponsoredRents",
  "sponsoredRentsApart",
]);

let unreadablePaths = new Set<string>();
const pathId = (ns: string, keyPath: string) => `${ns}.${keyPath}`;

// Empty payloads encrypted when password lock is enabled before any account exists.
const ENCRYPTION_PATH_DEFAULTS: Record<EncryptedAppKeyPath, unknown> = {
  accounts: [],
  trustchain: keyRingPersistedInitialState,
  agentIntentIdentity: {},
  wallet: exportWalletState({
    wallet: walletInitialState,
    contacts: contactsInitialState,
    avatar: initialAvatarState,
  }),
  sponsoredRents: [],
  sponsoredRentsApart: [],
};

for (const [, keyPath] of encryptedDataPaths) {
  if (ENCRYPTION_PATH_DEFAULTS[keyPath] === undefined) {
    throw new Error(`[db] missing ENCRYPTION_PATH_DEFAULTS for "${keyPath}"`);
  }
}

function ensureEncryptedPathInMemory(ns: string, keyPath: EncryptedAppKeyPath): void {
  const memory = memoryNamespaces[ns]!;
  const current = get(memory, keyPath);
  if (current === undefined || current === null) {
    set(memory, keyPath, ENCRYPTION_PATH_DEFAULTS[keyPath]);
  }
}

function decryptPath(
  ns: string,
  keyPath: EncryptedAppKeyPath,
  encrypted: string,
  encryptionKey: string,
): unknown {
  let decrypted = JSON.parse(decryptData(encrypted, encryptionKey));

  for (const path of encryptedDataPaths) {
    if (ns === path[0] && keyPath === path[1] && (decrypted as { data?: unknown }).data) {
      decrypted = (decrypted as { data: unknown }).data;
      break;
    }
  }

  return decrypted;
}

function decryptEncryptedPathInMemory(
  ns: string,
  keyPath: EncryptedAppKeyPath,
  encryptionKey: string,
) {
  const memory = memoryNamespaces[ns]!;
  const val = get(memory, keyPath);
  if (typeof val !== "string") return;
  set(memory, keyPath, decryptPath(ns, keyPath, val, encryptionKey));
}

type UnlockRead = {
  readonly decrypted: Array<[string, EncryptedAppKeyPath, unknown]>;
  readonly missing: Array<[string, EncryptedAppKeyPath]>;
  readonly unreadable: string[];
  readableRequiredPaths: number;
};

function readPathForUnlock(
  read: UnlockRead,
  ns: string,
  keyPath: EncryptedAppKeyPath,
  val: unknown,
  encryptionKey: string,
): void {
  const optional = OPTIONAL_ENCRYPTED_PATHS.has(keyPath);
  if (val === null || val === undefined) read.missing.push([ns, keyPath]);
  else if (typeof val !== "string" && !optional) read.readableRequiredPaths++;

  // no need to decode if already decoded; "" is corrupt ciphertext, not a decoded value
  if (typeof val !== "string") return;
  try {
    read.decrypted.push([ns, keyPath, decryptPath(ns, keyPath, val, encryptionKey)]);
    if (!optional) read.readableRequiredPaths++;
  } catch (err) {
    log("db", "setEncryptionKey failure: " + String(err));
    if (!optional) throw new DBWrongPassword();
    read.unreadable.push(pathId(ns, keyPath));
  }
}

/**
 * Register a keyPath in db that is encrypted
 * This will decrypt the keyPath at this moment, and will be used
 * in `save` to encrypt it back
 * Resolves true when it checked a password: a path decrypted, or the held key matched.
 */
async function setEncryptionKey(
  encryptionKey: string,
  currentEncryptionKey?: string,
): Promise<boolean> {
  await waitForReload();
  if (typeof encryptionKey !== "string" || !encryptionKey) throw new DBWrongPassword();
  const replacesHeldKey = assertHeldKey(currentEncryptionKey);

  const read: UnlockRead = { decrypted: [], missing: [], unreadable: [], readableRequiredPaths: 0 };
  for (const [ns, keyPath] of encryptedDataPaths) {
    const val = await getKey(ns, keyPath, null);
    readPathForUnlock(read, ns, keyPath, val, encryptionKey);
  }
  const { decrypted, missing, unreadable } = read;
  // An optional path proves nothing: another path must show that this key is the password.
  if (unreadable.length > 0 && !replacesHeldKey && read.readableRequiredPaths === 0) {
    throw new DBWrongPassword();
  }

  // Nothing changes until every required path decrypts: a partial unlock would leave plaintext
  // that the next save writes out unencrypted, and a wrong key that passes isEncryptionKeyCorrect.
  const nsToSave = new Set<string>();
  for (const [ns, keyPath] of encryptedDataPaths) {
    nsToSave.add(ns);
    if (!encryptionKeys[ns]) encryptionKeys[ns] = {};
    encryptionKeys[ns]![keyPath] = encryptionKey;
  }
  for (const [ns, keyPath, value] of decrypted) set(memoryNamespaces[ns]!, keyPath, value);
  for (const [ns, keyPath] of missing) ensureEncryptedPathInMemory(ns, keyPath);
  // A path that decrypts now is saved encrypted again, whatever an earlier unlock found.
  unreadablePaths = new Set(unreadable);

  for (const ns of nsToSave) {
    await save(ns);
  }
  return replacesHeldKey || decrypted.length > 0;
}
async function removeEncryptionKey(currentEncryptionKey?: string): Promise<boolean> {
  await waitForReload();
  const removesHeldKey = assertHeldKey(currentEncryptionKey);
  const nsToSave = new Set<string>();
  for (const [ns, keyPath] of encryptedDataPaths) {
    nsToSave.add(ns);
    await ensureNSLoaded(ns);
    const encryptionKey = encryptionKeys[ns]?.[keyPath];
    if (encryptionKey && !unreadablePaths.has(pathId(ns, keyPath))) {
      try {
        decryptEncryptedPathInMemory(ns, keyPath, encryptionKey);
      } catch (err) {
        log("db", "removeEncryptionKey failure: " + String(err));
        throw err;
      }
    }
    ensureEncryptedPathInMemory(ns, keyPath);
    set(encryptionKeys, `${ns}.${keyPath}`, undefined);
  }

  for (const ns of nsToSave) {
    await save(ns);
  }
  return removesHeldKey;
}

/**
 * Set a key in the given namespace
 */
/** The setKey calls that wait for a namespace read and have not queued their save yet. */
const settingKeys = new Set<Promise<void>>();

async function setKey<K>(ns: string, keyPath: string, value: K): Promise<void> {
  // A reload flushes first, so a setKey that waits for the reload must not hold that flush.
  await waitForReload();
  const setting = setKeyAndSave(ns, keyPath, value);
  settingKeys.add(setting);
  try {
    await setting;
  } finally {
    settingKeys.delete(setting);
  }
}

async function setKeyAndSave<K>(ns: string, keyPath: string, value: K): Promise<void> {
  if (ns === "app") {
    assertAppNamespaceSetKeyAllowed(keyPath);
  }
  if (unreadablePaths.has(pathId(ns, topKeyOf(keyPath)))) {
    throw new Error(`[db] setKey("${ns}", "${keyPath}"): its ciphertext is unreadable and kept`);
  }
  await ensureNSLoaded(ns);
  set(memoryNamespaces[ns]!, keyPath, value);
  // Track keyPath to identify what triggered the save
  if (!saveTriggers.has(ns)) {
    saveTriggers.set(ns, new Set());
  }
  saveTriggers.get(ns)!.add(keyPath);
  // saveAndLog logs the failure once for all the setKey calls that the save holds.
  save(ns).catch(() => undefined);
}

/**
 * Get a key in the given namespace
 */
async function getKey<V>(
  ns: string,
  keyPath: string,
  defaultValue?: V,
): Promise<V | Record<string, V> | undefined> {
  await waitForReload();
  await ensureNSLoaded(ns);
  if (!keyPath) return (memoryNamespaces[ns] as Record<string, V>) || defaultValue;
  return get(memoryNamespaces[ns], keyPath, defaultValue) as V;
}

/**
 * Check if a key has been decrypted
 *
 * /!\ it consider encrypted if it's string and can't JSON.parse, so
 *     can brings false-positive if bad used
 */
async function hasBeenDecrypted(): Promise<boolean> {
  // conventionally we check the first path
  const [ns, keyPath] = encryptedDataPaths[0];
  const v = await getKey(ns, keyPath);
  if (typeof v !== "string") return true;
  try {
    JSON.parse(v);
    return true;
  } catch {
    return false;
  }
}

/**
 * Build payload for app namespace: allowed keys + keepLegacy keys only when replacement not written.
 */
function buildAppNamespacePayload(memory: Record<string, unknown>): Record<string, unknown> {
  const payload = pick(memory, [...APP_NAMESPACE_ALLOWED_KEY_PATHS]) as Record<string, unknown>;
  for (const [legacyKey, { replacedBy }] of Object.entries(APP_NAMESPACE_KEEP_LEGACY)) {
    if (payload[replacedBy] === undefined && memory[legacyKey] !== undefined) {
      payload[legacyKey] = memory[legacyKey];
    }
  }
  return payload;
}

/**
 * Save given namespace to corresponding file, in atomic way
 */
async function saveToDisk(ns: string) {
  if (!DBPath) throw new NoDBPathGiven();
  const memory = memoryNamespaces[ns];
  // Loading it again here would queue a save behind this one, which waits for it.
  const resetClearedNamespace = !memory;
  if (resetClearedNamespace) {
    saveTriggers.delete(ns);
    return;
  }

  const startTime = Date.now();
  const triggersSet = saveTriggers.get(ns);
  const triggers = triggersSet ? Array.from(triggersSet) : [];

  const raw = ns === "app" ? buildAppNamespacePayload(memory) : memory;
  const clone = cloneDeep(raw);

  // encrypt fields
  const namespacedEncryptionKeys = encryptionKeys[ns];
  if (namespacedEncryptionKeys) {
    for (const keyPath in namespacedEncryptionKeys) {
      if (namespacedEncryptionKeys.hasOwnProperty(keyPath)) {
        const encryptionKey = namespacedEncryptionKeys[keyPath];
        if (!encryptionKey) continue; // eslint-disable-line no-continue
        if (unreadablePaths.has(pathId(ns, keyPath))) continue; // eslint-disable-line no-continue
        const val = get(clone, keyPath);
        const payload = val ?? ENCRYPTION_PATH_DEFAULTS[keyPath as EncryptedAppKeyPath];
        if (val === undefined || val === null) {
          set(memory, keyPath, payload);
        }
        const encrypted = encryptData(JSON.stringify(payload), encryptionKey);
        set(clone, keyPath, encrypted);
      }
    }
  }
  const fileContent = JSON.stringify({
    data: clone,
  });
  const filePath = path.resolve(DBPath, `${ns}.json`);
  await writeFile(filePath, fileContent);

  const duration = Date.now() - startTime;
  const sizeInBytes = Buffer.byteLength(fileContent, "utf8");
  const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
  const triggersStr = ` | ${triggers.join(", ")}`;
  console.log(`${ns}.json saved in ${duration}ms (${sizeInMB} MB)${triggersStr}`);
  saveTriggers.delete(ns);
}
async function cleanCache() {
  await setKey("app", "countervalues", null);
  await save("app");
}
async function resetAll() {
  await waitForReload();
  if (!DBPath) throw new NoDBPathGiven();
  const resetting = deleteAppNamespace(DBPath);
  // A setKey during the reset would load the old app.json again and save it back.
  reloading = resetting.catch(() => undefined);
  await resetting;
}
async function deleteAppNamespace(dbPath: string) {
  // A read already in progress would put the old data back in memory after the reset.
  await loadingNamespaces.get("app")?.catch(() => undefined);
  memoryNamespaces.app = null;
  encryptionKeys = {}; // Clear encryption keys to prevent re-encryption of old data
  unreadablePaths = new Set();
  // A write already in progress would put the old data back after the unlink.
  await saversByNamespace.get("app")?.inFlight();
  await fs.unlink(path.resolve(dbPath, "app.json")).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== "ENOENT") throw e;
  });
}
function isEncryptionKeyCorrect(encryptionKey: string | undefined) {
  const [ns, keyPath] = encryptedDataPaths[0]; // conventionally we check the first path
  const current = encryptionKeys[ns]?.[keyPath];
  return typeof current === "string" && !!current && current === encryptionKey;
}
// The db stays decrypted after an auto-lock: replacing or removing the held key without it
// would change the password without knowing it.
function assertHeldKey(currentEncryptionKey: string | undefined): boolean {
  if (!hasEncryptionKey()) return false;
  if (!isEncryptionKeyCorrect(currentEncryptionKey)) throw new DBWrongPassword();
  return true;
}
function hasEncryptionKey() {
  const [ns, keyPath] = encryptedDataPaths[0]; // conventionally we check the first path
  try {
    return !!encryptionKeys[ns]![keyPath];
  } catch {
    return false;
  }
}

export default {
  init,
  reload,
  load,
  setEncryptionKey,
  removeEncryptionKey,
  isEncryptionKeyCorrect,
  hasEncryptionKey,
  setKey,
  getKey,
  hasBeenDecrypted,
  cleanCache,
  resetAll,
  flush,
  saveNow,
};
