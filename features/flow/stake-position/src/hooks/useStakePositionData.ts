import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useGetEarnPositionsQuery, useRefreshEarnPositions } from "@domain/api-earn-positions";
import type { EarnPositions } from "@domain/entity-earn-position";
import { resolveStakePositionData } from "../logic/stakePositionData";
import { answerStakePositionUnavailable } from "../stakePositionRequestStore";
import {
  POLL_INTERVAL_MS,
  POLL_TIMEOUT_MS,
  STALE_REREAD_DELAY_MS,
  clearStakePositionTransaction,
  getStakePositionTransaction,
  isWithinTransactedWindow,
  positionKeyOf,
  showsStakePositionTransaction,
  subscribeToStakePositionTransactions,
  type StakePositionKey,
  type TransactedPosition,
} from "../stakePositionTransactions.internals";
import type { ShownStakePositionRequest, StakePositionData } from "../types";

const REFETCH_OLDER_THAN_S = 30;

const LOADING: StakePositionData = { kind: "loading" };
const UNAVAILABLE: StakePositionData = { kind: "unavailable" };

export type UseStakePositionDataInput = Readonly<{
  request: Pick<ShownStakePositionRequest, "id" | "origin" | "positionId">;
  isOpen: boolean;
  network: string;
  ownerAddress: string;
}>;

function useAwaitedTransaction(
  position: StakePositionKey,
  openedAt: number,
): TransactedPosition | null {
  const key = positionKeyOf(position);
  const readTransaction = () => getStakePositionTransaction(key);
  const transaction = useSyncExternalStore(
    subscribeToStakePositionTransactions,
    readTransaction,
    readTransaction,
  );
  return transaction && isWithinTransactedWindow(transaction, openedAt) ? transaction : null;
}

type OpenSession = Readonly<{
  requestId: number;
  wasOpen: boolean;
  openedAt: number;
  count: number;
}>;

/**
 * Each open of a request is its own session: the surface can close and open again without the hook
 * unmounting, and what it waits for (the poll window, the reads that conclude) restarts with it.
 */
function useOpenSession(isOpen: boolean, requestId: number): OpenSession {
  const [session, setSession] = useState<OpenSession>(() => ({
    requestId,
    wasOpen: isOpen,
    openedAt: Date.now(),
    count: 0,
  }));

  if (isOpen && (!session.wasOpen || session.requestId !== requestId)) {
    setSession(current => ({
      requestId,
      wasOpen: true,
      openedAt: Date.now(),
      count: current.count + 1,
    }));
  } else if (!isOpen && session.wasOpen) {
    setSession(current => ({ ...current, wasOpen: false }));
  }

  return session;
}

/** The timer runs while the surface is open only, and starts again for each open session. */
function usePollTimedOut(
  recordedAt: number | undefined,
  isOpen: boolean,
  session: number,
): boolean {
  const [timedOutFor, setTimedOutFor] = useState<string>();
  const key = recordedAt === undefined ? undefined : `${recordedAt}:${session}`;

  useEffect(() => {
    if (key === undefined || !isOpen) return;
    const timer = setTimeout(() => setTimedOutFor(key), POLL_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isOpen, key]);

  return key !== undefined && timedOutFor === key;
}

function useReadsFresh(position: StakePositionKey, awaitsTransaction: boolean): boolean {
  const key = positionKeyOf(position);
  const [freshKey, setFreshKey] = useState<string>();

  if (awaitsTransaction && freshKey !== key) setFreshKey(key);

  return awaitsTransaction || freshKey === key;
}

type ReadTimes = Readonly<{
  isFetching: boolean;
  isError: boolean;
  startedTimeStamp?: number;
  fulfilledTimeStamp?: number;
}>;

function hasReadSince(
  { isFetching, startedTimeStamp = 0, fulfilledTimeStamp = 0 }: ReadTimes,
  since: number,
): boolean {
  return fulfilledTimeStamp >= since || (startedTimeStamp >= since && !isFetching);
}

function isTransactionShown(
  transaction: TransactedPosition | null,
  positions: EarnPositions | undefined,
  { isFetching, isError, startedTimeStamp = 0 }: ReadTimes,
  positionId: string,
): boolean {
  if (transaction === null || positions === undefined) return false;
  const isReadAfterTransaction = !isFetching && !isError && startedTimeStamp >= transaction.at;
  return (
    isReadAfterTransaction &&
    showsStakePositionTransaction(transaction.action, positions, positionId)
  );
}

function useStaleFollowUp(
  queryKey: string,
  isStaleRead: boolean,
  refetch: () => void,
): number | undefined {
  const [askedAtByQuery, setAskedAtByQuery] = useState<Readonly<Record<string, number>>>({});
  const askedAt = askedAtByQuery[queryKey];
  const isDue = isStaleRead && askedAt === undefined;

  useEffect(() => {
    if (!isDue) return;
    const timer = setTimeout(() => {
      setAskedAtByQuery(current => ({ ...current, [queryKey]: Date.now() }));
      refetch();
    }, STALE_REREAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isDue, queryKey, refetch]);

  return askedAt;
}

export function useStakePositionData({
  request,
  isOpen,
  network,
  ownerAddress,
}: UseStakePositionDataInput): StakePositionData {
  const { id, origin, positionId } = request;
  const { openedAt, count: sessionCount } = useOpenSession(isOpen, id);
  const refreshEarnPositions = useRefreshEarnPositions();
  const position = { ownerAddress, positionId };
  const transaction = useAwaitedTransaction(position, openedAt);
  const readsFresh = useReadsFresh(position, transaction !== null);
  const queryKey = `${network}:${ownerAddress}:${readsFresh}`;
  const isTimedOut = usePollTimedOut(transaction?.at, isOpen, sessionCount);
  const isWaiting = transaction !== null && !isTimedOut;

  const query = useGetEarnPositionsQuery(
    { network, address: ownerAddress, fresh: readsFresh },
    {
      skip: !isOpen,
      refetchOnMountOrArgChange: REFETCH_OLDER_THAN_S,
      pollingInterval: isWaiting && isOpen ? POLL_INTERVAL_MS : 0,
    },
  );
  const { currentData: positions, isError, isFetching, refetch } = query;

  const showsTransaction = isTransactionShown(transaction, positions, query, positionId);

  useEffect(() => {
    if (!showsTransaction) return;
    clearStakePositionTransaction({ ownerAddress, positionId });
    refreshEarnPositions(ownerAddress);
  }, [ownerAddress, positionId, refreshEarnPositions, showsTransaction]);

  const isPolling = isWaiting && !showsTransaction;
  const hasReadThisOpen = hasReadSince(query, openedAt);
  const isStaleRead =
    isOpen && !isPolling && positions?.isStale === true && (hasReadThisOpen || !isFetching);
  const followUpAt = useStaleFollowUp(queryKey, isStaleRead, refetch);
  const isAwaitingFollowUp = isStaleRead && followUpAt === undefined;
  const canConclude =
    hasReadSince(query, Math.max(openedAt, followUpAt ?? 0)) && !isAwaitingFollowUp;

  const resolved = useMemo(
    () => resolveStakePositionData({ positions, isError, positionId, isPolling, retry: refetch }),
    [isError, isPolling, positionId, positions, refetch],
  );
  const isConclusion = resolved.kind === "notFound" || resolved.kind === "error";
  const needsRead = isOpen && isConclusion && !hasReadThisOpen && !isFetching;

  useEffect(() => {
    if (needsRead) refetch();
  }, [needsRead, refetch]);

  const mayConclude = canConclude && !(isPolling && resolved.kind === "notFound");
  const data = isConclusion && !mayConclude ? LOADING : resolved;
  const isUnavailableToEarn =
    origin === "earn" && (data.kind === "notFound" || data.kind === "error");

  useEffect(() => {
    if (isUnavailableToEarn) answerStakePositionUnavailable(id);
  }, [id, isUnavailableToEarn]);

  const openData = isUnavailableToEarn ? UNAVAILABLE : data;
  const [lastOpenData, setLastOpenData] = useState<StakePositionData>(LOADING);
  if (isOpen && lastOpenData !== openData) setLastOpenData(openData);

  return isOpen ? openData : lastOpenData;
}
