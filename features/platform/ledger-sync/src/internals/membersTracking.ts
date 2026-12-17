import { z } from "zod";
import type { LedgerSyncMembersArg } from "./api";

/** The id RTK Query gives a request, as the tracking compares it: not any string. */
export const LedgerSyncRequestIdSchema = z.string().brand<"LedgerSyncRequestId">();

export type LedgerSyncRequestId = z.infer<typeof LedgerSyncRequestIdSchema>;

/** What the hook reads of the request of the members list it shows. */
export type MembersRequestView = Readonly<{
  requestId?: LedgerSyncRequestId | undefined;
  isFetching: boolean;
}>;

/**
 * What a `useLedgerSyncMembers` remembers of the requests of one argument: the request it first
 * saw, and whether one completed after that.
 */
export type MembersTracking = Readonly<{
  arg: LedgerSyncMembersArg;
  /** The request the hook first saw for `arg`: a cached one that completed, one in flight, or none. */
  requestId: LedgerSyncRequestId | undefined;
  /** A request was in flight when the hook first read `arg`: the hook joined it. */
  joinedRequest: boolean;
  /** A request of `arg` completed after the hook first read it. Kept through the refetches. */
  completed: boolean;
}>;

/** The tracking of a hook that reads `arg` for the first time. */
/** Whether two arguments read the same cache entry: the same client and stream, a new object or not. */
function isSameMembersArg(a: LedgerSyncMembersArg, b: LedgerSyncMembersArg): boolean {
  return (
    a.clientId === b.clientId &&
    a.streamRef?.treeId === b.streamRef?.treeId &&
    a.streamRef?.streamPath === b.streamRef?.streamPath
  );
}

export function startMembersTracking(
  arg: LedgerSyncMembersArg,
  request: MembersRequestView,
): MembersTracking {
  return { arg, requestId: request.requestId, joinedRequest: request.isFetching, completed: false };
}

/**
 * The tracking after a render that reads `arg` and `request`. It counts as completed after the
 * mount when a request is not in flight and is either the one the hook joined or another than the
 * one it first saw: request ids order the requests, not the clock. Another `arg` starts over. The
 * same object comes back when nothing changed.
 */
export function trackMembersCompletion(
  tracking: MembersTracking,
  arg: LedgerSyncMembersArg,
  request: MembersRequestView,
): MembersTracking {
  const current = isSameMembersArg(tracking.arg, arg)
    ? tracking
    : startMembersTracking(arg, request);
  const hasCompleted =
    !request.isFetching &&
    request.requestId !== undefined &&
    (current.joinedRequest || request.requestId !== current.requestId);
  return hasCompleted && !current.completed ? { ...current, completed: true } : current;
}

/** What a screen shows of the request, from what the query holds. */
export type MembersLoading = Readonly<{
  isPending: boolean;
  isLoading: boolean;
  isFetching: boolean;
}>;

/**
 * Pending: neither the list nor a failure yet. Offline, a fetch that waits for the network is not
 * a fetch in progress, so neither loading nor fetching.
 */
export function membersLoadingOf({
  hasData,
  hasError,
  isFetching,
  isOnline,
}: Readonly<{
  hasData: boolean;
  hasError: boolean;
  isFetching: boolean;
  isOnline: boolean;
}>): MembersLoading {
  const isPending = !hasError && !hasData;
  return {
    isPending,
    isLoading: isPending && isFetching && isOnline,
    isFetching: isFetching && isOnline,
  };
}
