import type { UpdateEvent } from "@shared/cloud-sync";

export type CloudSyncCallContext = {
  callInFlight: boolean;
  signalInFlight: AbortSignal | undefined;
  /**
   * The guard of the `destroy` in flight, if any. The SDK runs one call at a time, so the one
   * `deleted-data` update that arrives while it is set is the one that `destroy` emits.
   */
  deletionGuard: (() => boolean) | undefined;
};

export type SaveUnderSignal<Data> = (
  event: UpdateEvent<Data>,
  options: { signal: AbortSignal | undefined },
) => Promise<void>;

export function createCloudSyncCallContext(): CloudSyncCallContext {
  return { callInFlight: false, signalInFlight: undefined, deletionGuard: undefined };
}

/** Runs `call` with `signal` as the signal its saves see, released when `call` settles. */
export async function runWithSignal(
  context: CloudSyncCallContext,
  signal: AbortSignal | undefined,
  call: () => Promise<void>,
): Promise<void> {
  if (context.callInFlight) throw new Error("CloudSyncSDK locked (call in flight)");
  context.callInFlight = true;
  context.signalInFlight = signal;
  try {
    await call();
  } finally {
    context.callInFlight = false;
    context.signalInFlight = undefined;
  }
}

/** Saves `event` under the signal of the call in flight, or nothing once it aborted. */
export function saveUnderSignal<Data>(
  context: CloudSyncCallContext,
  saveNewUpdate: SaveUnderSignal<Data>,
  event: UpdateEvent<Data>,
): Promise<void> {
  const { signalInFlight } = context;
  if (signalInFlight?.aborted) return Promise.resolve();
  return saveNewUpdate(event, { signal: signalInFlight });
}

/**
 * Saves `event` with `save`, unless it is the deletion of a `destroy` whose guard says it was
 * superseded: an empty document must not replace the one of the key ring that is current.
 */
export function saveUnlessDeletionSuperseded<Data>(
  context: CloudSyncCallContext,
  event: UpdateEvent<Data>,
  save: () => Promise<void>,
): Promise<void> {
  if (event.type === "deleted-data" && context.deletionGuard?.() === false) {
    return Promise.resolve();
  }
  return save();
}

/** Runs `destroy` with `shouldSaveDeletion` as the guard of its deletion, dropped when it settles. */
export async function destroyWithGuard(
  context: CloudSyncCallContext,
  shouldSaveDeletion: (() => boolean) | undefined,
  destroy: () => Promise<void>,
): Promise<void> {
  context.deletionGuard = shouldSaveDeletion;
  try {
    await destroy();
  } finally {
    context.deletionGuard = undefined;
  }
}
