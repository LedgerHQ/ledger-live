import { useEffect, useMemo, useState } from "react";
import { selectHasKeyRingMemberKey, selectIsKeyRingMember } from "@domain/entity-key-ring";
import { selectKeyRingSession } from "@features/platform-key-ring";
import type { LedgerSyncMembers, LedgerSyncMembersOptions } from "../types";
import { errorOf, ledgerSyncApi, membersArgOf, selectLedgerSyncOnline } from "../internals/api";
import { useLedgerSyncDispatch, useLedgerSyncSelector } from "../internals/store";

/**
 * The members of the key tree, fetched again on mount, focus, reconnection and key rotation,
 * never retried. The query is keyed on the stream: a member key change alone does not fetch it
 * again. While the network is down a fetch waits instead of failing, and the list or the error
 * already shown stays. While the query is in error, `onError` runs after each render. A `refetch` without a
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
  const session = useLedgerSyncSelector(selectKeyRingSession);
  const isMember = useLedgerSyncSelector(selectIsKeyRingMember);
  const hasMemberKey = useLedgerSyncSelector(selectHasKeyRingMemberKey);
  // Changes with the key of the key tree, so a rotation refetches the members.
  const streamRef = useMemo(() => client.getStream(session)?.ref ?? null, [client, session]);
  const arg = useMemo(() => membersArgOf(client, streamRef), [client, streamRef]);
  const isOnline = useLedgerSyncSelector(selectLedgerSyncOnline);
  const skip = streamRef === null || !(isMember && hasMemberKey);
  const [mountedAt] = useState(Date.now);
  // The argument whose request completed after the mount, kept through the refetches.
  const [completedArg, setCompletedArg] = useState<typeof arg | null>(null);

  const subscription = membersEndpoint.useQuerySubscription(arg, {
    skip,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  // Read apart from the subscription: a refetch while skipped still shows its result.
  const query = membersEndpoint.useQueryState(arg);

  // A request in flight at mount is joined: its outcome counts as fetched after mount.
  const [requestIdAtMount] = useState(() => (query.isFetching ? query.requestId : undefined));
  const isCompletedAfterMount =
    !query.isFetching &&
    query.startedTimeStamp !== undefined &&
    (query.startedTimeStamp >= mountedAt || query.requestId === requestIdAtMount);
  if (isCompletedAfterMount && completedArg !== arg) setCompletedArg(arg);

  const error = errorOf(query.error);
  // The error stays until a success, through the refetches.
  const isError = error !== null;
  // The list of the current key tree and client only: the one of a previous one is not shown.
  const members = query.currentData;
  const isPending = !isError && members === undefined;

  useEffect(() => {
    if (error) {
      onError(error);
    }
  }, [onError, error]);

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
    isFetchedAfterMount: isCompletedAfterMount || completedArg === arg,
    isPending,
    refetch,
  };
}

const membersEndpoint = ledgerSyncApi.endpoints.listLedgerSyncMembers;
