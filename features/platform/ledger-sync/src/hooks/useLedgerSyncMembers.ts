import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { selectHasKeyRingMemberKey, selectIsKeyRingMember } from "@domain/entity-key-ring";
import { selectKeyRingSession } from "@features/platform-key-ring";
import type { LedgerSyncMembers, LedgerSyncMembersOptions } from "../types";
import {
  errorOf,
  ledgerSyncApi,
  membersArgOf,
  selectLedgerSyncMembersError,
  selectLedgerSyncOnline,
} from "../internals/api";
import {
  LedgerSyncRequestIdSchema,
  membersLoadingOf,
  startMembersTracking,
  trackMembersCompletion,
} from "../internals/membersTracking";
import {
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * The members of the key tree, fetched again on mount, focus, reconnection and key rotation,
 * never retried. The query is keyed on the stream: a member key change alone does not fetch it
 * again. While the network is down a fetch waits instead of failing, and the list or the error
 * already shown stays. `onError` runs once for each failing request, on the latest callback. A
 * `refetch` without a member key fails with `LedgerSyncMembersUnresolvedError`.
 *
 * The hook only wires: which request counts as fetched after the mount, and what loads, are the
 * functions of `internals/membersTracking`, tested apart.
 *
 * @example
 * ```ts
 * const { handleError } = useLedgerSyncErrorRecovery({
 *   client,
 *   onReset,
 *   namedTreeNotFound: "reset",
 *   unresolvedMembers: "ignore",
 * });
 * const { data: instances, isLoading } = useLedgerSyncMembers({ client, onError: handleError });
 * ```
 */
export function useLedgerSyncMembers({
  client,
  onError,
}: LedgerSyncMembersOptions): LedgerSyncMembers {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();
  const session = useLedgerSyncSelector(selectKeyRingSession);
  const isMember = useLedgerSyncSelector(selectIsKeyRingMember);
  const hasMemberKey = useLedgerSyncSelector(selectHasKeyRingMemberKey);
  // Changes with the key of the key tree, so a rotation refetches the members.
  const streamRef = useMemo(() => client.getStream(session)?.ref ?? null, [client, session]);
  const arg = useMemo(() => membersArgOf(client, streamRef), [client, streamRef]);
  const isOnline = useLedgerSyncSelector(selectLedgerSyncOnline);
  const skip = streamRef === null || !(isMember && hasMemberKey);
  const subscription = membersEndpoint.useQuerySubscription(arg, {
    skip,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  // Read apart from the subscription: a refetch while skipped still shows its result.
  const query = membersEndpoint.useQueryState(arg);

  const request = {
    requestId:
      query.requestId === undefined ? undefined : LedgerSyncRequestIdSchema.parse(query.requestId),
    isFetching: query.isFetching,
  };
  const [tracking, setTracking] = useState(() => startMembersTracking(arg, request));
  const nextTracking = trackMembersCompletion(tracking, arg, request);
  if (nextTracking !== tracking) setTracking(nextTracking);

  const error = errorOf(query.error);
  // The error stays until a success, through the refetches.
  const isError = error !== null;
  // The list of the current key tree and client only: the one of a previous one is not shown.
  const members = query.currentData;
  const loading = membersLoadingOf({
    hasData: members !== undefined,
    hasError: isError,
    isFetching: query.isFetching,
    isOnline,
  });

  // The failure is reported once per request, to the latest `onError`, and only while the cache
  // still holds it: a reset that dropped it already answered it.
  const reportError = useEffectEvent((failure: Error) => {
    if (selectLedgerSyncMembersError(store.getState(), arg) === query.error) onError(failure);
  });
  // Keyed on the request too: two requests can fail with the same Error object.
  useEffect(() => {
    if (error && !query.isFetching && query.requestId !== undefined) reportError(error);
  }, [error, query.requestId, query.isFetching]);

  async function refetch() {
    if (skip) {
      await dispatch(membersEndpoint.initiate(arg, { subscribe: false, forceRefetch: true }));
    } else {
      await subscription.refetch();
    }
  }

  return {
    data: members,
    error,
    isLoading: loading.isLoading,
    isError,
    isFetching: loading.isFetching,
    isFetchedAfterMount: nextTracking.completed,
    isPending: loading.isPending,
    refetch,
  };
}

const membersEndpoint = ledgerSyncApi.endpoints.listLedgerSyncMembers;
