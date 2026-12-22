import isEmpty from "lodash/isEmpty";
import { defer, filter, map, Subject, type Observable } from "rxjs";
import { log } from "@ledgerhq/logs";
import { liveAppStorageKey } from "@ledgerhq/live-common/wallet-api/storageKey";
import { bootstrap, store as storeBridge } from "~/renderer/bridge";

type StoreObject = Record<string, unknown>;
type Mutate = (state: StoreObject) => StoreObject;
type Mutation = { mutate: Mutate; done: boolean };

// Main persists mutations in the order they are sent: the cache replays the ones that have not
// failed, in that order, over the last state main is known to hold.
let persisted: StoreObject = bootstrap.liveAppStore;
let queue: Mutation[] = [];
// Synchronous on purpose: the Recover funnel reads it on first render.
let cache: StoreObject = persisted;
let lastStartedWrite = 0;
const writes = new Subject<{ id: number; storageKey: string; value: string }>();

export function observeStoreWrites(key: string, storeId: string): Observable<string> {
  const storageKey = liveAppStorageKey(storeId, key);
  return defer(() => {
    const subscribedAfter = lastStartedWrite;
    return writes.pipe(
      filter(write => write.id > subscribedAfter && write.storageKey === storageKey),
      map(write => write.value),
    );
  });
}

export function getStoreValue<T>(key: string, storeId: string): T | undefined {
  const storageKey = liveAppStorageKey(storeId, key);
  const value = Object.hasOwn(cache, storageKey) ? cache[storageKey] : undefined;
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return isEmpty(value) ? undefined : (value as T);
}

const replay = (mutations: Mutation[], state: StoreObject): StoreObject =>
  mutations.reduce((next, { mutate }) => mutate(next), state);

async function commit(mutate: Mutate, persist: () => Promise<void>): Promise<void> {
  const next = mutate(cache);
  const mutation: Mutation = { mutate, done: false };
  queue.push(mutation);
  cache = next;
  try {
    await persist();
    mutation.done = true;
  } catch (error) {
    queue = queue.filter(other => other !== mutation);
    cache = replay(queue, persisted);
    throw error;
  } finally {
    const pending = queue.findIndex(other => !other.done);
    const settled = pending === -1 ? queue.length : pending;
    persisted = replay(queue.slice(0, settled), persisted);
    queue = queue.slice(settled);
  }
}

export async function setStoreValue(key: string, value: string, storeId: string): Promise<void> {
  const storageKey = liveAppStorageKey(storeId, key);
  const id = ++lastStartedWrite;
  await commit(
    state => ({ ...state, [storageKey]: value }),
    () => storeBridge.set(storageKey, value),
  );
  writes.next({ id, storageKey, value });
}

export async function resetStore(): Promise<void> {
  await commit(
    () => ({}),
    () => storeBridge.clear(),
  );
  // Best effort: nothing reads the legacy file, and a hard reset must still finish.
  await storeBridge.clearLegacy().catch((error: unknown) => {
    log("store", "could not clear the legacy Live App store", error);
  });
}
