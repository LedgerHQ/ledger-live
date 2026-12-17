import type { ZodType } from "zod";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import { classifyKeyRingError, type KeyRingStream } from "@features/platform-key-ring";
import type { KeyRingCallOptions, KeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import type { KeyRingVisualConfig, KeyRingWatchConfig } from "../cloudSync/keyRingWatchConfig";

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
  localIncrementUpdate: (options: KeyRingCallOptions) => Promise<void>;
};

/** The options of one loop with their defaults applied, and the state its steps share. */
export type WatchLoopContext<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
> = {
  readonly params: KeyRingWatchLoopParams<UserState, LocalState, Update, Schema, DistantState>;
  readonly visualPendingTimeout: number;
  readonly pollingInterval: number;
  readonly initialTimeout: number;
  readonly userIntentDebounce: number;
  readonly notificationsEnabled: boolean;
  /** Set once by `stopLoop`: a cycle in flight ends at its next step and reports no error. */
  unsubscribed: boolean;
  readonly stopController: AbortController;
  /** True while a cycle runs: a second cycle never starts beside it. */
  pending: boolean;
  /** True while `onRefreshNeeded` runs: no cycle and no second refresh starts beside it. */
  refreshing: boolean;
  /** Set by a notification that asks for a refresh during a cycle: it starts when the cycle ends. */
  refreshQueued: boolean;
  timeout: ReturnType<typeof setTimeout> | null;
  visualTimeout: ReturnType<typeof setTimeout> | null;
};

/** Applies the defaults of the timings to `params`. Starts nothing. */
export function createWatchLoopContext<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(
  params: KeyRingWatchLoopParams<UserState, LocalState, Update, Schema, DistantState>,
): WatchLoopContext<UserState, LocalState, Update, Schema, DistantState> {
  const { watchConfig, visualConfig } = params;
  return {
    params,
    visualPendingTimeout: visualConfig?.visualPendingTimeout || 1000,
    pollingInterval: watchConfig?.pollingInterval || 10000,
    initialTimeout: watchConfig?.initialTimeout || 1000,
    userIntentDebounce: watchConfig?.userIntentDebounce || 1000,
    notificationsEnabled: watchConfig?.notificationsEnabled || false,
    unsubscribed: false,
    stopController: new AbortController(),
    pending: false,
    refreshing: false,
    refreshQueued: false,
    timeout: null,
    visualTimeout: null,
  };
}

/**
 * Runs one cycle: pulls, applies the local incremental update, then pushes the local diff, then
 * starts the refresh a notification queued meanwhile. Does nothing when a cycle or a refresh is
 * already running, or the loop is stopped.
 */
export async function runCycle<UserState, LocalState, Update, Schema extends ZodType, DistantState>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
): Promise<void> {
  if (context.pending || context.refreshing || context.unsubscribed) return;
  context.pending = true;
  const { setVisualPending } = context.params;
  if (setVisualPending) {
    context.visualTimeout = setTimeout(() => setVisualPending(true), context.visualPendingTimeout);
  }
  try {
    await syncOnce(context);
  } catch (error) {
    await routeLoopError(context, error);
  } finally {
    context.pending = false;
    clearVisualTimeout(context);
    if (setVisualPending && !context.unsubscribed) setVisualPending(false);
  }
  if (context.refreshQueued && !context.unsubscribed) await refreshKeyTree(context);
}

async function syncOnce<UserState, LocalState, Update, Schema extends ZodType, DistantState>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
): Promise<void> {
  const {
    params: {
      walletsync,
      cloudSync,
      stream,
      onStartPolling,
      getState,
      localStateSelector,
      latestDistantStateSelector,
      localIncrementUpdate,
    },
  } = context;
  const options = { signal: context.stopController.signal };
  if (onStartPolling) onStartPolling();
  await cloudSync.pull(stream, options);
  if (context.unsubscribed) return;
  await localIncrementUpdate(options);
  if (context.unsubscribed) return;
  const state = getState();
  const diff = walletsync.diffLocalToDistant(
    localStateSelector(state),
    latestDistantStateSelector(state),
  );
  if (diff.hasChanges) await cloudSync.push(stream, diff.nextState, options);
}

/**
 * Sends an error of a cycle or of the notification stream where it belongs: a rotation or a
 * removal asks for a refresh, any other error goes to `onError` (or `console.error`). Does
 * nothing once the loop stopped.
 */
export async function routeLoopError<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
  error: unknown,
): Promise<void> {
  if (context.unsubscribed) return;
  if (asksForRefresh(error)) {
    await refreshKeyTree(context);
    return;
  }
  reportLoopError(context, error);
}

/**
 * Routes an error of the notification stream as `routeLoopError` does, except that a refresh it
 * asks for while a cycle runs is queued until that cycle ends, so the cycle never merges or
 * pushes beside the refresh.
 */
export async function routeNotificationError<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
  error: unknown,
): Promise<void> {
  if (context.pending && !context.refreshing && !context.unsubscribed && asksForRefresh(error)) {
    context.refreshQueued = true;
    return;
  }
  await routeLoopError(context, error);
}

function asksForRefresh(error: unknown): boolean {
  const category = classifyKeyRingError(error);
  return category === "member-removed" || category === "outdated";
}

/**
 * Calls `onRefreshNeeded` unless a refresh already runs, and clears the queued refresh it
 * covers; a refresh that throws goes to `onError`, unless the loop stopped meanwhile.
 */
export async function refreshKeyTree<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>): Promise<void> {
  context.refreshQueued = false;
  if (context.refreshing) return;
  context.refreshing = true;
  try {
    await context.params.onRefreshNeeded();
  } catch (refreshError) {
    reportLoopError(context, refreshError);
  } finally {
    context.refreshing = false;
  }
}

/** Hands an error to `onError` (or `console.error`), unless the loop stopped. */
export function reportLoopError<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
  error: unknown,
): void {
  if (context.unsubscribed) return;
  const { onError } = context.params;
  if (onError) onError(error);
  else console.error(error);
}

/** Schedules the next poll in `delayMs`; each poll schedules the one after it, then runs a cycle. */
export function schedulePoll<UserState, LocalState, Update, Schema extends ZodType, DistantState>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
  delayMs: number,
): void {
  context.timeout = setTimeout(() => {
    schedulePoll(context, context.pollingInterval);
    void runCycle(context);
  }, delayMs);
}

/** Moves the next poll to `userIntentDebounce` from now. Does nothing once the loop stopped. */
export function debounceUserIntent<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>): void {
  if (context.unsubscribed) return;
  if (context.timeout) clearTimeout(context.timeout);
  schedulePoll(context, context.userIntentDebounce);
}

/** Stops the polling and aborts the signal of the cycle in flight. */
export function stopLoop<UserState, LocalState, Update, Schema extends ZodType, DistantState>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
): void {
  context.unsubscribed = true;
  context.stopController.abort();
  if (context.timeout) clearTimeout(context.timeout);
  clearVisualTimeout(context);
}

function clearVisualTimeout<UserState, LocalState, Update, Schema extends ZodType, DistantState>(
  context: WatchLoopContext<UserState, LocalState, Update, Schema, DistantState>,
): void {
  if (context.visualTimeout) clearTimeout(context.visualTimeout);
  context.visualTimeout = null;
}
