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
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * The members of the key tree, fetched again on mount, focus, reconnection and key rotation,
 * never retried. The query is keyed on the stream: a member key change alone does not fetch it
 * again. While the network is down a fetch waits instead of failing, and the list or the error
 * already shown stays. `onError` runs once for each failing request, on the latest callback. A `refetch` without a
 * member key fails with `LedgerSyncMembersUnresolvedError`.
 *
 * @example
 * ```ts
 * const { handleError } = useLedgerSyncErrorRecovery({ client, onReset });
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

  // The requests this hook sees complete are tracked by request id, not by the clock: a request
  // in flight when the hook first reads an argument is joined, and counts as fetched after mount.
  const [tracking, setTracking] = useState(() => startTracking(arg, query));
  const current = tracking.arg === arg ? tracking : startTracking(arg, query);
  const hasCompleted =
    !query.isFetching &&
    query.requestId !== undefined &&
    (current.joinedRequest || query.requestId !== current.requestId);
  const next = hasCompleted && !current.completed ? { ...current, completed: true } : current;
  if (next !== tracking) setTracking(next);

  const error = errorOf(query.error);
  // The error stays until a success, through the refetches.
  const isError = error !== null;
  // The list of the current key tree and client only: the one of a previous one is not shown.
  const members = query.currentData;
  const isPending = !isError && members === undefined;

  // The failure is reported once per request, to the latest `onError`, and only while the cache
  // still holds it: a reset that dropped it already answered it.
  const reportError = useEffectEvent((failure: Error) => {
    if (selectLedgerSyncMembersError(store.getState(), arg) === query.error) onError(failure);
  });
  useEffect(() => {
    if (error) reportError(error);
  }, [error]);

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
    // Offline, a fetch that waits for the network is not a fetch in progress.
    isLoading: isPending && query.isFetching && isOnline,
    isError,
    isFetching: query.isFetching && isOnline,
    isFetchedAfterMount: next.completed,
    isPending,
    refetch,
  };
}

const membersEndpoint = ledgerSyncApi.endpoints.listLedgerSyncMembers;

function startTracking(
  arg: ReturnType<typeof membersArgOf>,
  query: Readonly<{ requestId?: string; isFetching: boolean }>,
) {
  return {
    arg,
    requestId: query.requestId,
    joinedRequest: query.isFetching,
    completed: false,
  };
}
