import type { SerializedError } from "@reduxjs/toolkit";
import { defaultSerializeQueryArgs } from "@reduxjs/toolkit/query";
import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import { selectHasKeyRingMemberKey } from "@domain/entity-key-ring";
import {
  selectKeyRingSession,
  type KeyRingAcceptMembershipRequestOptions,
  type KeyRingClient,
  type KeyRingServiceStatus,
  type KeyRingSession,
  type KeyRingStreamRef,
  type KeyRingTreeUpdate,
  type KeyRingMember,
} from "@features/platform-key-ring";
import { LedgerSyncMembersUnresolvedError } from "../errors";
import type { LedgerSyncCloudSyncPort } from "../types";
import type { LedgerSyncRootState } from "./store";

const LEDGER_SYNC_MEMBERS_TAG = "LedgerSyncMembers";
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
      queryFn: async ({ client, streamRef }, { getState, signal }) => {
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        const state = readRootState(getState());
        if (!selectHasKeyRingMemberKey(state)) {
          return { error: new LedgerSyncMembersUnresolvedError(membersQueryKey(streamRef)) };
        }
        return settle(() => client.listMembers(selectKeyRingSession(state)));
      },
      // One entry per key tree stream: a key rotation changes the stream, so the list is fetched again.
      serializeQueryArgs: ({ endpointName, endpointDefinition, queryArgs }) =>
        defaultSerializeQueryArgs({
          endpointName,
          endpointDefinition,
          queryArgs: { streamRef: queryArgs.streamRef },
        }),
      providesTags: [LEDGER_SYNC_MEMBERS_TAG],
      keepUnusedDataFor: UNUSED_DATA_LIFETIME_SECONDS,
    }),
    getKeyRingServiceStatus: build.query<KeyRingServiceStatus, KeyRingClient>({
      queryFn: (client, { signal }) => settleWithRetries(() => client.serviceStatus(), signal),
      // One status whatever the client, as one backend serves it.
      serializeQueryArgs: ({ endpointName }) => endpointName,
      keepUnusedDataFor: UNUSED_DATA_LIFETIME_SECONDS,
    }),
    restoreKeyRing: build.mutation<KeyRingTreeUpdate, LedgerSyncRestoreArg>({
      queryFn: async ({ client }, { getState, signal }) => {
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        const session = selectKeyRingSession(readRootState(getState()));
        return settleWithRetries(() => client.restore(session), signal);
      },
    }),
    destroyLedgerSync: build.mutation<null, LedgerSyncDestroyArg>({
      queryFn: async ({ client, cloudSync }, { getState, signal }) => {
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        const session = selectKeyRingSession(readRootState(getState()));
        return settle(async () => {
          const stream = client.getStream(session);
          if (!stream) return null;
          await cloudSync.destroy(stream);
          await client.destroy(session);
          // A result RTK Query accepts: `undefined` logs an error in development.
          return null;
        });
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
        if (!(await whenOnline(getState, signal))) return { error: abortedError() };
        const session = getStartSession() ?? selectKeyRingSession(readRootState(getState()));
        return settle(() => client.acceptMembershipRequest(session, getPairingOptions()));
      },
    }),
  }),
});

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

/** The members list of the key tree stream `streamRef`, fetched with `client`. */
export type LedgerSyncMembersArg = Readonly<{
  client: KeyRingClient;
  streamRef: KeyRingStreamRef | null;
}>;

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
  return Object.assign(new Error(error.message), { name: error.name ?? "Error" });
}

type LedgerSyncRestoreArg = Readonly<{ client: KeyRingClient }>;

type LedgerSyncDestroyArg = Readonly<{
  client: KeyRingClient;
  cloudSync: LedgerSyncCloudSyncPort;
}>;

type LedgerSyncMembershipRequestArg = Readonly<{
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

async function settleWithRetries<T>(
  run: () => Promise<T>,
  signal: AbortSignal,
): Promise<{ data: T } | { error: Error }> {
  // Sequential: each retry waits for the previous failure, with a growing delay.
  for (let failureCount = 0; ; failureCount++) {
    const result = await settle(run);
    if ("data" in result || failureCount >= QUERY_RETRIES || signal.aborted) {
      return result;
    }
    await delay(Math.min(FIRST_RETRY_DELAY_MS * 2 ** failureCount, MAX_RETRY_DELAY_MS), signal);
    // An abort ends the wait early: the failure stands, the client is not called again.
    if (signal.aborted) return result;
  }
}

/** Resolves true once the network is up, false if the request is aborted while it waits. */
async function whenOnline(getState: () => unknown, signal: AbortSignal): Promise<boolean> {
  // Sequential: polls until the network is back, and stops with the request.
  while (!selectLedgerSyncOnline(readRootState(getState()))) {
    if (signal.aborted) return false;
    await delay(ONLINE_POLL_MS, signal);
  }
  return true;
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
