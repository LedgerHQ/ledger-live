import type { UpdateEvent } from "@shared/cloud-sync";

export type CloudSyncCallContext = {
  callInFlight: boolean;
  signalInFlight: AbortSignal | undefined;
};

export type SaveUnderSignal<Data> = (
  event: UpdateEvent<Data>,
  options: { signal: AbortSignal | undefined },
) => Promise<void>;

export function createCloudSyncCallContext(): CloudSyncCallContext {
  return { callInFlight: false, signalInFlight: undefined };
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
