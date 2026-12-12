import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ZodType, z } from "zod";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import {
  type KeyRingClient,
  type KeyRingDispatch,
  type KeyRingSession,
} from "@features/platform-key-ring";
import type { KeyRingWatchConfig, KeyRingWatchLoopHandle } from "../cloudSync/keyRingWatchConfig";
import type { KeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import { makeLocalIncrementalUpdate } from "../incrementalUpdates";
import { createKeyRingWatchLoop } from "../internals/keyRingWatchLoop";
import {
  openWatchedStream,
  resetLedgerSyncState,
  shouldResetOnError,
  toWalletSyncError,
} from "./useWalletSyncWatcher.internals";

/**
 * Runs the watch loop both apps share: pulls and pushes the Ledger Wallet document while the flag
 * is enabled and the session opens a stream, that is while this instance is a Ledger Sync member.
 * An error classified `outdated` or `member-removed` calls `onRefreshNeeded` instead of being
 * reported; a reported `not-allowed` or `member-removed` error, whether it comes from a cycle,
 * from a failed refresh or from the notification stream, stops the loop and resets the key ring
 * state and the saved document, so a response still in flight saves nothing after the reset. Any port that changes identity restarts the loop, so pass module-level
 * selectors and memoized callbacks.
 *
 * Lifecycle: while the flag is off or the session opens no stream, the hook reports no pending
 * cycle and no error, and `onUserRefresh` does nothing. Otherwise the loop starts with the effect
 * and stops on cleanup, when a port changes identity or the component unmounts. `onUserRefresh`
 * keeps one identity for the life of the component and always reaches the loop that is running.
 *
 * @example
 * ```ts
 * // Module level: a new selector on each render would restart the loop.
 * function localStateSelector(state: State): WalletSyncLocalState { ... }
 * function latestWalletStateSelector(state: State) { ... }
 *
 * export function useWatchWalletSync(): WalletSyncUserState {
 *   const keyRing = useTrustchainSdk();
 *   return useWalletSyncWatcher({
 *     walletSyncFeature: useFeature("lldWalletSync"),
 *     keyRing,
 *     session: useSelector(selectKeyRingSession),
 *     cloudSync: useCloudSyncSDK(),
 *     walletsync: useWalletsync(),
 *     getState: useGetState(),
 *     dispatch: useDispatch(),
 *     localStateSelector,
 *     latestDistantStateSelector,
 *     latestWalletStateSelector,
 *     saveUpdate: useSaveUpdate(),
 *     onRefreshNeeded: useOnTrustchainRefreshNeeded(keyRing),
 *   });
 * }
 * ```
 */
export function useWalletSyncWatcher<
  State,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState = z.infer<Schema>,
>({
  walletSyncFeature,
  keyRing,
  session,
  cloudSync,
  walletsync,
  getState,
  dispatch,
  localStateSelector,
  latestDistantStateSelector,
  latestWalletStateSelector,
  saveUpdate,
  onRefreshNeeded,
}: WalletSyncWatcherPorts<State, LocalState, Update, Schema, DistantState>): WalletSyncUserState {
  const [visualPending, setVisualPending] = useState(true);
  const [walletSyncError, setWalletSyncError] = useState<Error | null>(null);
  const onUserRefreshRef = useRef<() => void>(noop);
  const onUserRefresh = useCallback(() => onUserRefreshRef.current(), []);
  const state = useMemo(
    () => ({ visualPending, walletSyncError, onUserRefresh }),
    [visualPending, walletSyncError, onUserRefresh],
  );

  useEffect(() => {
    const stream = openWatchedStream(keyRing, session, walletSyncFeature?.enabled);
    if (!stream) {
      onUserRefreshRef.current = noop;
      setVisualPending(false);
      setWalletSyncError(null);
      return;
    }

    const localIncrementUpdate = makeLocalIncrementalUpdate({
      walletsync,
      getState,
      latestWalletStateSelector,
      localStateSelector,
      saveUpdate,
    });

    let loop: KeyRingWatchLoopHandle | undefined;
    let stopRequested = false;
    function onLoopError(thrown: unknown) {
      const error = toWalletSyncError(thrown);
      if (shouldResetOnError(error)) {
        stopRequested = true;
        loop?.unsubscribe();
        resetLedgerSyncState(dispatch);
      }
      setWalletSyncError(error);
    }

    loop = createKeyRingWatchLoop({
      walletsync,
      cloudSync,
      stream,
      watchConfig: walletSyncFeature?.params?.watchConfig,
      localIncrementUpdate,
      setVisualPending,
      getState,
      localStateSelector,
      latestDistantStateSelector,
      onError: onLoopError,
      onStartPolling: () => setWalletSyncError(null),
      onRefreshNeeded: () => onRefreshNeeded(session),
    });

    // The loop reports an error that comes while it starts before this handle exists.
    if (stopRequested) loop.unsubscribe();
    onUserRefreshRef.current = loop.onUserRefreshIntent;

    return loop.unsubscribe;
  }, [
    walletSyncFeature,
    keyRing,
    session,
    cloudSync,
    walletsync,
    getState,
    dispatch,
    localStateSelector,
    latestDistantStateSelector,
    latestWalletStateSelector,
    saveUpdate,
    onRefreshNeeded,
  ]);

  return state;
}

/** What the app shows of the watch loop. */
export type WalletSyncUserState = {
  /** A cycle is running longer than the visual timeout. */
  visualPending: boolean;
  /** The error of the last cycle, cleared when the next one starts. */
  walletSyncError: Error | null;
  /**
   * Runs a cycle soon instead of waiting for the next poll. Stable across loop restarts and
   * always bound to the running loop. No-op while the loop is off.
   */
  onUserRefresh: () => void;
};

/** The app's Ledger Sync feature flag: a new value restarts the loop. */
export type WalletSyncFeature =
  | Readonly<{ enabled?: boolean; params?: Readonly<{ watchConfig?: KeyRingWatchConfig }> | null }>
  | null
  | undefined;

/** What `useWalletSyncWatcher` needs from the app. Every port must keep its identity. */
export type WalletSyncWatcherPorts<
  State,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState = z.infer<Schema>,
> = Readonly<{
  /** The app's feature flag object as `useFeature` returns it. */
  walletSyncFeature: WalletSyncFeature;
  /** The app's key ring client: opens the stream of the session. */
  keyRing: KeyRingClient;
  /** From `useSelector(selectKeyRingSession)`. */
  session: KeyRingSession;
  /** From `useKeyRingCloudSync`. */
  cloudSync: KeyRingCloudSync<DistantState>;
  /** The app's data manager, from `createWalletsync` in live-wallet. */
  walletsync: CloudSyncDataManager<LocalState, Update, Schema, DistantState>;
  /** Reads the current store state, not a render snapshot. */
  getState: () => State;
  /**
   * Receives the reset actions when this instance is removed or not allowed: the store dispatch,
   * whose thunk `extraArgument` holds the key ring runtime the reset thunk reads.
   */
  dispatch: KeyRingDispatch;
  /** The part of the app state that Ledger Sync syncs. Module-level: a new function on each render would restart the loop. */
  localStateSelector: (state: State) => LocalState;
  /** The last saved document, or null before the first pull. Module-level, like the other selectors. */
  latestDistantStateSelector: (state: State) => DistantState | null;
  /** The last saved document and its version, as the incremental update compares them. Module-level, like the other selectors. */
  latestWalletStateSelector: (state: State) => { data: DistantState | null; version: number };
  /** Dispatches the saved document and, when not null, the new local state. */
  saveUpdate: (
    data: DistantState | null,
    version: number,
    newLocalState: LocalState | null,
  ) => Promise<void>;
  /** The key changed or this instance may have left: reload the key tree or reset. */
  onRefreshNeeded: (session: KeyRingSession) => Promise<void>;
}>;

function noop() {}
