import type { ZodType } from "zod";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import { classifyKeyRingError, type KeyRingStream } from "@features/platform-key-ring";
import type { KeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import type {
  KeyRingVisualConfig,
  KeyRingWatchConfig,
  KeyRingWatchLoopHandle,
} from "../cloudSync/keyRingWatchConfig";

/**
 * The watch loop on a key ring stream. Polls on a timer, and on notifications when enabled: each
 * cycle pulls, applies the local incremental update, then pushes the local diff. One cycle runs at
 * a time. An `outdated` or `member-removed` error calls `onRefreshNeeded` instead of `onError`.
 */
export function createKeyRingWatchLoop<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>({
  watchConfig,
  visualConfig,
  walletsync,
  cloudSync,
  stream,
  onRefreshNeeded,
  setVisualPending,
  onStartPolling,
  onError,
  getState,
  localStateSelector,
  latestDistantStateSelector,
  localIncrementUpdate,
}: KeyRingWatchLoopParams<
  UserState,
  LocalState,
  Update,
  Schema,
  DistantState
>): KeyRingWatchLoopHandle {
  const visualPendingTimeout = visualConfig?.visualPendingTimeout || 1000;
  let unsubscribed = false;
  let pending = false;

  async function loop() {
    if (pending || unsubscribed) return;
    pending = true;
    const visualTimeout =
      setVisualPending && setTimeout(() => setVisualPending(true), visualPendingTimeout);
    try {
      if (onStartPolling) onStartPolling();
      await cloudSync.pull(stream);
      if (unsubscribed) return;
      await localIncrementUpdate();
      if (unsubscribed) return;
      const state = getState();
      const diff = walletsync.diffLocalToDistant(
        localStateSelector(state),
        latestDistantStateSelector(state),
      );
      if (diff.hasChanges) {
        await cloudSync.push(stream, diff.nextState);
      }
    } catch (error) {
      if (isRotationOrRemoval(error)) {
        await onRefreshNeeded();
        return;
      }
      if (unsubscribed) return;
      if (onError) onError(error);
      else console.error(error);
    } finally {
      pending = false;
      if (visualTimeout) clearTimeout(visualTimeout);
      if (setVisualPending) setVisualPending(false);
    }
  }

  const notificationsEnabled = watchConfig?.notificationsEnabled || false;
  const pollingInterval = watchConfig?.pollingInterval || 10000;
  const initialTimeout = watchConfig?.initialTimeout || 1000;
  const userIntentDebounce = watchConfig?.userIntentDebounce || 1000;

  function poll() {
    timeout = setTimeout(poll, pollingInterval);
    void loop();
  }
  let timeout = setTimeout(poll, initialTimeout);

  const notificationsSub = notificationsEnabled
    ? cloudSync.listenNotifications(stream).subscribe(() => {
        void loop();
      })
    : null;

  return {
    onUserRefreshIntent() {
      if (unsubscribed) return;
      clearTimeout(timeout);
      timeout = setTimeout(poll, userIntentDebounce);
    },
    unsubscribe() {
      unsubscribed = true;
      clearTimeout(timeout);
      if (notificationsSub) notificationsSub.unsubscribe();
    },
  };
}

function isRotationOrRemoval(error: unknown): boolean {
  const category = classifyKeyRingError(error);
  return category === "member-removed" || category === "outdated";
}

/** Options of `createKeyRingWatchLoop`. */
export type KeyRingWatchLoopParams<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
> = {
  watchConfig?: KeyRingWatchConfig;
  visualConfig?: KeyRingVisualConfig;
  /** The data manager that resolves, applies and diffs the synced document. */
  walletsync: CloudSyncDataManager<LocalState, Update, Schema, DistantState>;
  cloudSync: KeyRingCloudSync<DistantState>;
  /** The stream of the session the loop syncs on. */
  stream: KeyRingStream;
  /** The key changed or this instance left: reload the key tree or reset. */
  onRefreshNeeded: () => Promise<void>;
  /** Called with true when a cycle outlasts the visual timeout, with false when it ends. */
  setVisualPending?: (b: boolean) => void;
  /** Called at the start of each cycle. */
  onStartPolling?: () => void;
  /** Any other cycle error. Without it the loop logs the error with `console.error`. */
  onError?: (e: unknown) => void;
  getState: () => UserState;
  localStateSelector: (state: UserState) => LocalState;
  latestDistantStateSelector: (state: UserState) => DistantState | null;
  /** Applies the last pulled document to the local state, usually `makeLocalIncrementalUpdate`. */
  localIncrementUpdate: () => Promise<void>;
};
