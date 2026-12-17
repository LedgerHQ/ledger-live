import type { SerializedError } from "@reduxjs/toolkit";
import { defaultSerializeQueryArgs, type QueryCacheKey } from "@reduxjs/toolkit/query";
import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import { selectHasKeyRingMemberKey } from "@domain/entity-key-ring";
import {
  hasKeyRingMemberKey,
  isSameKeyRingMember,
  selectKeyRingSession,
  type KeyRingAcceptMembershipRequestOptions,
  type KeyRingClient,
  type KeyRingServiceStatus,
  type KeyRingSession,
  type KeyRingStreamRef,
  type KeyRingTreeUpdate,
  type KeyRingMember,
} from "@features/platform-key-ring";
import { LedgerSyncDestroyPartialError, LedgerSyncMembersUnresolvedError } from "../errors";
import type { LedgerSyncCloudSyncPort } from "../types";
import { clientIdentityOf, type LedgerSyncClientId } from "./clientIdentity";
import {
  isLedgerSyncOperationCurrent,
  startLedgerSyncOperation,
  type LedgerSyncOperation,
} from "./operation";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

const LEDGER_SYNC_MEMBERS_TAG = "LedgerSyncMembers";
const MEMBERS_ENDPOINT_NAME = "listLedgerSyncMembers";
const MEMBERS_QUERY_NAME = "useGetMembers";
// The query library's defaults, kept: an unused result for 5 minutes, 3 retries with backoff.
const UNUSED_DATA_LIFETIME_SECONDS = 300;
const QUERY_RETRIES = 3;
const FIRST_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 30_000;
const ONLINE_POLL_MS = 250;

/**
 * The Ledger Sync api. Its requests call the app's key ring client, not a backend: each endpoint
 * is a `queryFn` on a `fakeBaseQuery`, and the arguments hold only public values (the client, the
 * key tree stream reference, callbacks). A `queryFn` reads the session itself, with
 * `selectKeyRingSession`, so no key reaches the arguments, the logs or the cache.
 */
export const ledgerSyncApi = createApi({
  reducerPath: "ledgerSyncApi",
  baseQuery: fakeBaseQuery<Error>(),
  tagTypes: [LEDGER_SYNC_MEMBERS_TAG],
  endpoints: build => ({
    listLedgerSyncMembers: build.query<KeyRingMember[], LedgerSyncMembersArg>({
      queryFn: ({ client, streamRef }, { getState, signal }) =>
        listMembers(client, streamRef, getState, signal),
      // One entry per key tree stream and client: a key rotation changes the stream, a rebuilt
      // client is another one, so the list is fetched again.
      serializeQueryArgs: ({ endpointName, endpointDefinition, queryArgs }) =>
        defaultSerializeQueryArgs({
          endpointName,
          endpointDefinition,
          queryArgs: { streamRef: queryArgs.streamRef, clientId: queryArgs.clientId },
        }),
      providesTags: [LEDGER_SYNC_MEMBERS_TAG],
      keepUnusedDataFor: UNUSED_DATA_LIFETIME_SECONDS,
    }),
    getKeyRingServiceStatus: build.query<KeyRingServiceStatus, LedgerSyncStatusArg>({
      queryFn: ({ client }, { getState, signal }) =>
        settleWithRetries(() => client.serviceStatus(), getState, signal),
      // One status per client: a client rebuilt after an environment change reaches another backend.
      serializeQueryArgs: ({ endpointName, queryArgs }) => `${endpointName}(${queryArgs.clientId})`,
      keepUnusedDataFor: UNUSED_DATA_LIFETIME_SECONDS,
    }),
    restoreKeyRing: build.mutation<KeyRingTreeUpdate, LedgerSyncRestoreArg>({
      queryFn: async ({ client, retry }, { getState, signal }) => {
        // The restore belongs to the key ring it starts on, and ends if that one changed meanwhile.
        const operation = startLedgerSyncOperation(readRootState(getState()));
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        if (!isLedgerSyncOperationCurrent(readRootState(getState()), operation)) {
          return { error: abortedError() };
        }
        const { session } = operation;
        return retry
          ? settleWithRetries(() => client.restore(session), getState, signal)
          : settle(() => client.restore(session));
      },
    }),
    destroyLedgerSync: build.mutation<LedgerSyncBackupDeletion, LedgerSyncDestroyArg>({
      queryFn: async (arg, { getState, signal }) => {
        // The deletion belongs to the key ring it starts on: nothing runs if that one changed.
        const operation = startLedgerSyncOperation(readRootState(getState()));
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        return settle(() => deleteBackup(arg, operation, () => readRootState(getState())));
      },
    }),
    /**
     * The one argument that leads to a session: a pairing started with the "session" binding keeps
     * the session of its start, not the latest one, so `getStartSession` hands it over. A getter
     * keeps the session out of the values that the logs and the request state hold.
     */
    acceptLedgerSyncMembershipRequest: build.mutation<
      KeyRingTreeUpdate | null,
      LedgerSyncMembershipRequestArg
    >({
      queryFn: async ({ client, getStartSession, getPairingOptions }, { getState, signal }) => {
        // The pairing belongs to the key ring it starts on: no handshake if that one changed while
        // the network was down.
        const startSession = getStartSession();
        const operation = startLedgerSyncOperation(readRootState(getState()), startSession);
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        if (!isLedgerSyncOperationCurrent(readRootState(getState()), operation)) {
          return { error: abortedError() };
        }
        const session = startSession ?? operation.session;
        return settle(() => client.acceptMembershipRequest(session, getPairingOptions()));
      },
    }),
  }),
});

async function listMembers(
  client: KeyRingClient,
  streamRef: KeyRingStreamRef | null,
  getState: () => unknown,
  signal: AbortSignal,
): Promise<{ data: KeyRingMember[] } | { error: Error }> {
  if (!(await whenOnline(getState, signal))) return { error: abortedError() };
  // Read after the wait: the key ring may have changed while the network was down.
  const state = readRootState(getState());
  if (!selectHasKeyRingMemberKey(state)) {
    return { error: new LedgerSyncMembersUnresolvedError(membersQueryKey(streamRef)) };
  }
  const session = selectKeyRingSession(state);
  // A request for a stream never fetches, nor reports, another one's members.
  if (!isStreamOf(client, session, streamRef)) return { error: abortedError() };
  const result = await settle(() => client.listMembers(session));
  if (signal.aborted) return result;
  // The outcome, a list or a failure, is accepted only while its stream is still the current one.
  const currentSession = selectKeyRingSession(readRootState(getState()));
  if (!isStreamOf(client, currentSession, streamRef)) return { error: abortedError() };
  // The outcome of a member that is gone is not the current member's: ask again as the current one.
  if (isSameKeyRingMember(session, currentSession)) return result;
  return listMembers(client, streamRef, getState, signal);
}

function isStreamOf(
  client: KeyRingClient,
  session: KeyRingSession,
  streamRef: KeyRingStreamRef | null,
): boolean {
  const current = client.getStream(session)?.ref ?? null;
  if (current === null || streamRef === null) return current === streamRef;
  return current.treeId === streamRef.treeId && current.streamPath === streamRef.streamPath;
}

/**
 * Forgets every members list and members failure of the cache: they belong to the key ring that
 * was reset, so a key ring that joins the same stream again does not meet them. A thunk.
 */
export function dropLedgerSyncMembers() {
  return function drop(dispatch: LedgerSyncDispatch, getState: () => unknown): void {
    const queries = readRootState(getState()).ledgerSyncApi?.queries ?? {};
    for (const [queryCacheKey, query] of Object.entries(queries)) {
      if (query?.endpointName !== MEMBERS_ENDPOINT_NAME) continue;
      dispatch(
        ledgerSyncApi.internalActions.removeQueryResult({
          queryCacheKey: queryCacheKey as QueryCacheKey,
        }),
      );
    }
  };
}

/**
 * Deletes the Cloud Sync data, then leaves the key tree, for the key ring `operation` started on.
 * Nothing remote runs for a key ring that changed since. A failure to leave the key tree after the
 * Cloud Sync data was deleted is a `LedgerSyncDestroyPartialError`, and the next attempt, for the
 * same member, stream and client, does not delete the Cloud Sync data again, unless a document was
 * saved since, as a watcher upload does: the data is back, so it is deleted again.
 */
async function deleteBackup(
  { client, cloudSync, memory }: LedgerSyncDestroyArg,
  operation: LedgerSyncOperation,
  readState: () => LedgerSyncRootState,
): Promise<LedgerSyncBackupDeletion> {
  const { session } = operation;
  if (!hasKeyRingMemberKey(session)) return { type: "no-member-key" };
  if (!isLedgerSyncOperationCurrent(readState(), operation)) return { type: "superseded" };
  const stream = client.getStream(session);
  if (!stream) return { type: "no-key-tree" };
  if (!memory.isCloudSyncDeleted(session, stream.ref)) {
    await cloudSync.destroy(stream, {
      // Superseded, the deletion must not empty the wallet state of the key ring that is current.
      shouldSaveDeletion: () => isLedgerSyncOperationCurrent(readState(), operation),
    });
    memory.rememberCloudSyncDeleted(session, stream.ref);
  }
  try {
    const { treeDestroyed } = await client.destroy(session);
    memory.forget();
    return { type: "deleted", treeDestroyed };
  } catch (error) {
    throw new LedgerSyncDestroyPartialError(error);
  }
}

/** The failure the cache holds for the members list of `arg`, if any. */
export function selectLedgerSyncMembersError(
  state: LedgerSyncRootState,
  arg: LedgerSyncMembersArg,
): Error | SerializedError | undefined {
  const apiState = state as unknown as Parameters<
    ReturnType<typeof ledgerSyncApi.endpoints.listLedgerSyncMembers.select>
  >[0];
  return ledgerSyncApi.endpoints.listLedgerSyncMembers.select(arg)(apiState).error;
}

/** Invalidates the members list, which a mounted `useLedgerSyncMembers` fetches again. */
export function invalidateLedgerSyncMembers() {
  return ledgerSyncApi.util.invalidateTags([LEDGER_SYNC_MEMBERS_TAG]);
}

/**
 * Whether the network is up, as the app's `setupListeners` reports it to the Ledger Sync api. The
 * queries do not run while it is down, and the mutations wait for it, as the query library did.
 */
export function selectLedgerSyncOnline(state: LedgerSyncRootState): boolean {
  return state.ledgerSyncApi?.config.online ?? true;
}

/**
 * The members list of the key tree stream `streamRef`, fetched with `client`. `clientId` tells a
 * client rebuilt after an environment change from the one it replaces: the query library compares
 * the arguments by what it can serialize, and a client holds only functions.
 */
export type LedgerSyncMembersArg = Readonly<{
  client: KeyRingClient;
  clientId: LedgerSyncClientId;
  streamRef: KeyRingStreamRef | null;
}>;

/** The key ring status, fetched with `client`; `clientId` as in {@link LedgerSyncMembersArg}. */
export type LedgerSyncStatusArg = Readonly<{ client: KeyRingClient; clientId: LedgerSyncClientId }>;

/** The argument of the members list of `streamRef`, fetched with `client`. */
export function membersArgOf(
  client: KeyRingClient,
  streamRef: KeyRingStreamRef | null,
): LedgerSyncMembersArg {
  return { client, clientId: clientIdentityOf(client), streamRef };
}

/** The argument of the key ring status fetched with `client`. */
export function statusArgOf(client: KeyRingClient): LedgerSyncStatusArg {
  return { client, clientId: clientIdentityOf(client) };
}

/** The query key of the members list, as the members error message shows it. */
export function membersQueryKey(streamRef: KeyRingStreamRef | null): readonly unknown[] {
  return [MEMBERS_QUERY_NAME, streamRef];
}

/**
 * An RTK Query error as an `Error`: an endpoint error as is, a thrown one rebuilt from its fields,
 * none as null.
 */
export function errorOf(error: Error | SerializedError | undefined): Error | null {
  if (error === undefined) return null;
  if (error instanceof Error) return error;
  // One Error per failure: a render that reads the same failure again gets the same Error.
  let rebuilt = rebuiltErrors.get(error);
  if (!rebuilt) {
    rebuilt = Object.assign(new Error(error.message), { name: error.name ?? "Error" });
    rebuiltErrors.set(error, rebuilt);
  }
  return rebuilt;
}

const rebuiltErrors = new WeakMap<SerializedError, Error>();

type LedgerSyncRestoreArg = Readonly<{
  client: KeyRingClient;
  /** True: a failure is sent again 3 times, after 1, 2 and 4 seconds. False: it stands. */
  retry: boolean;
}>;

/** What the backup deletion did, before `destroy` resets anything. */
export type LedgerSyncBackupDeletion =
  /** Both remote operations completed. */
  | Readonly<{ type: "deleted"; treeDestroyed: boolean }>
  /** The member has no key tree stream: nothing to delete remotely. */
  | Readonly<{ type: "no-key-tree" }>
  /** The member has no member key: nothing was done. */
  | Readonly<{ type: "no-member-key" }>
  /** The key ring changed since the operation started, before any remote call: nothing was done. */
  | Readonly<{ type: "superseded" }>;

/** Remembers, for one store, the Cloud Sync data that was deleted of a deletion that then failed. */
export type LedgerSyncDeletionMemory = Readonly<{
  isCloudSyncDeleted: (session: KeyRingSession, streamRef: KeyRingStreamRef) => boolean;
  rememberCloudSyncDeleted: (session: KeyRingSession, streamRef: KeyRingStreamRef) => void;
  forget: () => void;
}>;

/** The backup deletion that `operation` asks for with `client` and `cloudSync`. */
export type LedgerSyncDestroyArg = Readonly<{
  client: KeyRingClient;
  cloudSync: LedgerSyncCloudSyncPort;
  memory: LedgerSyncDeletionMemory;
}>;

/** The pairing a host starts: the client, its start session and its options, read by getters. */
export type LedgerSyncMembershipRequestArg = Readonly<{
  client: KeyRingClient;
  /**
   * The session the pairing was started with, or `undefined` for the latest one of the store once
   * the network is up. A function, so the key ring session is not part of the argument the logs
   * and the cache keep.
   */
  getStartSession: () => KeyRingSession | undefined;
  /**
   * Read when the pairing starts. A function, so the instance name it holds is not part of the
   * argument the logs and the cache keep.
   */
  getPairingOptions: () => KeyRingAcceptMembershipRequestOptions;
}>;

function readRootState(state: unknown): LedgerSyncRootState {
  return state as LedgerSyncRootState;
}

async function settle<T>(run: () => Promise<T>): Promise<{ data: T } | { error: Error }> {
  try {
    return { data: await run() };
  } catch (error) {
    return { error: asError(error) };
  }
}

/**
 * Runs `run`, and again after a failure up to 3 times, after 1, 2 and 4 seconds. Each attempt waits
 * for the network first, so a request does not fail while the app is offline.
 */
async function settleWithRetries<T>(
  run: () => Promise<T>,
  getState: () => unknown,
  signal: AbortSignal,
): Promise<{ data: T } | { error: Error }> {
  // Sequential: each retry waits for the previous failure, with a growing delay, and the network.
  for (let failureCount = 0; ; failureCount++) {
    if (!(await whenOnline(getState, signal))) return { error: abortedError() };
    const result = await settle(run);
    if ("data" in result || failureCount >= QUERY_RETRIES || signal.aborted) {
      return result;
    }
    await delay(Math.min(FIRST_RETRY_DELAY_MS * 2 ** failureCount, MAX_RETRY_DELAY_MS), signal);
    // An abort ends the wait early: the failure stands, the client is not called again.
    if (signal.aborted) return result;
  }
}

/** Resolves true once the network is up, false if the request is aborted, before or after. */
async function whenOnline(getState: () => unknown, signal: AbortSignal): Promise<boolean> {
  const isOnline = await untilOnline(getState, signal);
  // An abort can land as the wait ends: an aborted request never goes on to call the client.
  return isOnline && !signal.aborted;
}

function untilOnline(getState: () => unknown, signal: AbortSignal): Promise<boolean> {
  return new Promise(resolve => {
    const poll = setInterval(settleIfDone, ONLINE_POLL_MS);
    signal.addEventListener("abort", settleIfDone, { once: true });
    settleIfDone();

    function settleIfDone() {
      const isOnline = selectLedgerSyncOnline(readRootState(getState()));
      if (!isOnline && !signal.aborted) return;
      clearInterval(poll);
      signal.removeEventListener("abort", settleIfDone);
      resolve(isOnline);
    }
  });
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    const timeout = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
    function done() {
      clearTimeout(timeout);
      signal.removeEventListener("abort", done);
      resolve();
    }
  });
}

function abortedError(): Error {
  return new Error("The request was aborted");
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
