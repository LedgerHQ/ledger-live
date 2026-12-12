import type { Observable } from "rxjs";
import { CloudSyncSDK, type UpdateEvent } from "@shared/cloud-sync";
import type { KeyRingStream } from "@features/platform-key-ring";
import { streamCloudSyncKey } from "../internals/streamCloudSyncKey";

/**
 * Creates a Cloud Sync client that runs on key ring streams: the stream authenticates and
 * encrypts, so the client never sees a key. Apps get one through `useKeyRingCloudSync`.
 *
 * @example
 * ```ts
 * const cloudSync = createKeyRingCloudSync<DistantDocument>({
 *   apiBaseUrl: cloudSyncApiBaseUrl,
 *   slug: liveSlug,
 *   getCurrentVersion: () => latestDistantVersionSelector(store.getState()),
 *   saveNewUpdate,
 * });
 * const stream = keyRing.getStream(session);
 * if (stream) await cloudSync.pull(stream);
 * ```
 */
export function createKeyRingCloudSync<Data extends Record<string, unknown>>({
  apiBaseUrl,
  slug,
  getCurrentVersion,
  saveNewUpdate,
}: KeyRingCloudSyncParams<Data>): KeyRingCloudSync<Data> {
  // The SDK runs one call at a time, so the signal of the call in flight is the one its saves see.
  let callInFlight = false;
  let signalInFlight: AbortSignal | undefined;
  const sdk = new CloudSyncSDK<Data>({
    apiBaseUrl,
    slug,
    getCurrentVersion,
    saveNewUpdate: event =>
      signalInFlight?.aborted
        ? Promise.resolve()
        : saveNewUpdate(event, { signal: signalInFlight }),
  });
  async function runWithSignal(
    signal: AbortSignal | undefined,
    call: () => Promise<void>,
  ): Promise<void> {
    // A second call is the SDK's to reject as locked, and must not take over the signal.
    if (callInFlight) return call();
    callInFlight = true;
    signalInFlight = signal;
    try {
      await call();
    } finally {
      callInFlight = false;
      signalInFlight = undefined;
    }
  }
  // A stream gives the Cloud Sync key through its tree and path, and the auth through its `withAuth`.
  return {
    push(stream, data, options) {
      return runWithSignal(options?.signal, () =>
        sdk.push(streamCloudSyncKey(stream), stream.withAuth, data),
      );
    },
    pull(stream, options) {
      return runWithSignal(options?.signal, () =>
        sdk.pull(streamCloudSyncKey(stream), stream.withAuth),
      );
    },
    destroy(stream) {
      return runWithSignal(undefined, () =>
        sdk.destroy(streamCloudSyncKey(stream), stream.withAuth),
      );
    },
    listenNotifications(stream) {
      return sdk.listenNotifications(streamCloudSyncKey(stream), stream.withAuth);
    },
  };
}

/**
 * Cloud Sync on the stream of a key tree: the key ring authenticates and encrypts. Each call
 * takes the stream from `KeyRingClient.getStream`; key ring errors reach the caller unchanged,
 * for `classifyKeyRingError`.
 */
export interface KeyRingCloudSync<Data> {
  /**
   * Uploads the document as the next version and saves it. No-op when the server is ahead. When
   * `options.signal` aborts while the call is in flight, the document is still uploaded but not
   * saved.
   */
  push: (stream: KeyRingStream, data: Data, options?: KeyRingCallOptions) => Promise<void>;
  /**
   * Saves the newer document, if any. Throws `TrustchainOutdated` if the server has none left.
   * When `options.signal` aborts while the call is in flight, the response is not saved.
   */
  pull: (stream: KeyRingStream, options?: KeyRingCallOptions) => Promise<void>;
  /** Deletes the document on the server, then saves the deletion. */
  destroy: (stream: KeyRingStream) => Promise<void>;
  /** Emits on each update the server notifies for the document. */
  listenNotifications: (stream: KeyRingStream) => Observable<number>;
}

/**
 * Ties one call to the lifetime of its caller. Once `signal` aborts, whatever the call still has
 * to write, such as a response that arrives late, is dropped.
 */
export type KeyRingCallOptions = Readonly<{ signal?: AbortSignal }>;

/** Options of `createKeyRingCloudSync`. */
export type KeyRingCloudSyncParams<Data> = Readonly<{
  /** Base URL of the Cloud Sync API, from the app's environment parameters. */
  apiBaseUrl: string;
  /** Name of the synced document. The Ledger Wallet document is `liveSlug`. */
  slug: string;
  /** Version of the last saved document, or undefined before the first pull. */
  getCurrentVersion: () => number | undefined;
  /**
   * Saves each update event, usually built with `makeSaveNewUpdate`. `options.signal` is the one
   * of the `pull` or `push` that raised the event.
   */
  saveNewUpdate: (event: UpdateEvent<Data>, options?: KeyRingCallOptions) => Promise<void>;
}>;
