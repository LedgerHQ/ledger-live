import type { SerializedError } from "@reduxjs/toolkit";
import { defaultSerializeQueryArgs } from "@reduxjs/toolkit/query";
import { selectHasKeyRingMemberKey } from "@domain/entity-key-ring";
import {
  selectKeyRingSession,
  type KeyRingClient,
  type KeyRingHostPairingOptions,
  type KeyRingMember,
  type KeyRingServiceStatus,
  type KeyRingSession,
  type KeyRingStream,
  type KeyRingStreamRef,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import {
  fetchCloudSyncServiceStatus,
  type CloudSyncServiceStatus,
} from "@features/platform-wallet-sync";
import { ledgerSyncApi } from "@shared/api-services";
import { LedgerSyncMembersUnresolvedError } from "../errors";
import type { LedgerSyncCloudSyncPort } from "../types";
import type { LedgerSyncRootState } from "./store";

// Read while the endpoints are injected, at import: declared before them.
const LEDGER_SYNC_MEMBERS_TAG = "LedgerSyncMembers";
const LEDGER_SYNC_TAGS = [LEDGER_SYNC_MEMBERS_TAG] as const;
const MEMBERS_QUERY_NAME = "useGetMembers";
// The query library's defaults, kept: an unused result for 5 minutes, 3 retries with backoff.
const UNUSED_DATA_LIFETIME_SECONDS = 300;
const QUERY_RETRIES = 3;
const MAX_RETRY_DELAY_MS = 30_000;
const ONLINE_POLL_MS = 250;

/** The Ledger Sync endpoints, injected into the `ledgerSyncApi` service of `@shared/api-services`. */
export const ledgerSyncEndpoints = ledgerSyncApi
  .enhanceEndpoints({ addTagTypes: LEDGER_SYNC_TAGS })
  .injectEndpoints({
    endpoints: build => ({
      listLedgerSyncMembers: build.query<KeyRingMember[], LedgerSyncMembersArg>({
        queryFn: async ({ client, streamRef }, { getState }) => {
          await whenOnline(getState);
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
        queryFn: client => settleWithRetries(() => client.serviceStatus()),
        // One status whatever the client, as one backend serves it.
        serializeQueryArgs: ({ endpointName }) => endpointName,
        keepUnusedDataFor: UNUSED_DATA_LIFETIME_SECONDS,
      }),
      getCloudSyncServiceStatus: build.query<CloudSyncServiceStatus, string>({
        queryFn: cloudSyncApiBaseUrl =>
          settleWithRetries(() => fetchCloudSyncServiceStatus(cloudSyncApiBaseUrl)),
        serializeQueryArgs: ({ endpointName }) => endpointName,
        keepUnusedDataFor: UNUSED_DATA_LIFETIME_SECONDS,
      }),
      restoreKeyRing: build.mutation<KeyRingTreeUpdate, KeyRingClient>({
        queryFn: async (client, { getState }) => {
          await whenOnline(getState);
          const session = selectKeyRingSession(readRootState(getState()));
          return settleWithRetries(() => client.restore(session));
        },
      }),
      destroyLedgerSync: build.mutation<void, LedgerSyncDestroyArg>({
        queryFn: async ({ client, cloudSync }, { getState }) => {
          await whenOnline(getState);
          const session = selectKeyRingSession(readRootState(getState()));
          return settle(async () => {
            const stream = client.openStream(session);
            if (!stream) {
              return;
            }
            await cloudSync.destroy(stream);
            await client.destroy(session);
          });
        },
      }),
      hostLedgerSyncPairing: build.mutation<KeyRingTreeUpdate | null, LedgerSyncHostPairingArg>({
        queryFn: async ({ client, session, options }, { getState }) => {
          await whenOnline(getState);
          return settle(() =>
            client.hostPairing(session ?? selectKeyRingSession(readRootState(getState())), options),
          );
        },
      }),
    }),
  });

/** Invalidates the members list, which a mounted `useLedgerSyncMembers` fetches again. */
export function invalidateLedgerSyncMembers() {
  return ledgerSyncEndpoints.util.invalidateTags([LEDGER_SYNC_MEMBERS_TAG]);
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

/**
 * The members key of `stream`: its tree and path, in the shape the members error message has
 * always printed (`treeId`, `streamPath`).
 */
export function membersStreamRef(stream: KeyRingStream | null): KeyRingStreamRef | null {
  return stream ? { treeId: stream.id, streamPath: stream.path } : null;
}

/** The query key of the members list, as the members error message shows it. */
export function membersQueryKey(streamRef: KeyRingStreamRef | null): readonly unknown[] {
  return [MEMBERS_QUERY_NAME, streamRef];
}

/** An RTK Query error as an `Error`: an endpoint error as is, a thrown one rebuilt from its fields. */
export function errorOf(error: Error | SerializedError | undefined): Error | null {
  if (error === undefined || error instanceof Error) {
    return error ?? null;
  }
  return Object.assign(new Error(error.message), { name: error.name ?? "Error" });
}

type LedgerSyncDestroyArg = Readonly<{
  client: KeyRingClient;
  cloudSync: LedgerSyncCloudSyncPort;
}>;

type LedgerSyncHostPairingArg = Readonly<{
  client: KeyRingClient;
  /** Omitted: the session of the store when the pairing starts. */
  session: KeyRingSession | undefined;
  options: KeyRingHostPairingOptions;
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
): Promise<{ data: T } | { error: Error }> {
  // Sequential: each retry waits for the previous failure, with a growing delay.
  for (let failureCount = 0; ; failureCount++) {
    const result = await settle(run);
    if ("data" in result || failureCount >= QUERY_RETRIES) {
      return result;
    }
    await delay(Math.min(1000 * 2 ** failureCount, MAX_RETRY_DELAY_MS));
  }
}

async function whenOnline(getState: () => unknown): Promise<void> {
  // Sequential: polls until the network is back.
  while (!selectLedgerSyncOnline(readRootState(getState()))) {
    await delay(ONLINE_POLL_MS);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
