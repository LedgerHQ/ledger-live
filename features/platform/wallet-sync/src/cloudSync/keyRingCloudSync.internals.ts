import type { UpdateEvent } from "@shared/cloud-sync";

/**
 * Which call the Cloud Sync SDK is running and under which signal. The SDK runs one call at a
 * time, so the signal of the call in flight is the one its saves must see.
 */
export type CloudSyncCallContext = {
  /** True from the start to the end of a `push`, `pull` or `destroy`. */
  callInFlight: boolean;
  /** The signal of the call in flight, undefined when it has none. */
  signalInFlight: AbortSignal | undefined;
};

/** Saves an update event, told which signal the call that raised it runs under. */
export type SaveUnderSignal<Data> = (
  event: UpdateEvent<Data>,
  options: { signal: AbortSignal | undefined },
) => Promise<void>;

/** A context with no call in flight. */
export function createCloudSyncCallContext(): CloudSyncCallContext {
  return { callInFlight: false, signalInFlight: undefined };
}

/**
 * Runs `call` with `signal` as the signal its saves see, and releases it when `call` settles,
 * even if it throws. A call that starts while another is in flight runs as is, without taking
 * over the signal: the SDK rejects it as locked.
 */
export async function runWithSignal(
  context: CloudSyncCallContext,
  signal: AbortSignal | undefined,
  call: () => Promise<void>,
): Promise<void> {
  if (context.callInFlight) return call();
  context.callInFlight = true;
  context.signalInFlight = signal;
  try {
    await call();
  } finally {
    context.callInFlight = false;
    context.signalInFlight = undefined;
  }
}

/**
 * Saves `event` under the signal of the call in flight, or saves nothing when that signal
 * aborted.
 */
export function saveUnderSignal<Data>(
  context: CloudSyncCallContext,
  saveNewUpdate: SaveUnderSignal<Data>,
  event: UpdateEvent<Data>,
): Promise<void> {
  const { signalInFlight } = context;
  if (signalInFlight?.aborted) return Promise.resolve();
  return saveNewUpdate(event, { signal: signalInFlight });
}
