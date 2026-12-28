import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPoolList } from "@ledgerhq/coin-cardano/api/getPools";
import { APIGetPoolList, StakePool } from "@ledgerhq/coin-cardano/api/api-types";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { CardanoCoinConfig } from "@ledgerhq/coin-cardano/config";
import { CardanoDRepListError } from "@ledgerhq/coin-cardano/errors";
import { getCurrencyConfiguration } from "../../config";
import { log } from "@ledgerhq/logs";
import type { AnyAccountId } from "@ledgerhq/types-live";
import { useBridgeSync } from "../../bridge/react/context";
import type { SyncState } from "../../bridge/react/types";
import { useAccountSyncState } from "../../bridge/react/useAccountSyncState";
import { useDebounce } from "../../hooks/useDebounce";
import { getDRep, listDReps, type DRep, type DRepPage } from "./drep";
import { getPoolPageSize } from "./staking";

export function useCardanoFamilyPools(currency: CryptoCurrency): {
  pools: Array<StakePool>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onScrollEndReached: () => void;
  isSearching: boolean;
  isPaginating: boolean;
} {
  const [pools, setPools] = useState([] as Array<StakePool>);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isPaginating, setIsPaginating] = useState(false);
  const pageNo = useRef(1);
  const isPaginationDisabled = useRef(false);
  // Bumped on every reset, so a page requested before it is not appended after it.
  const generation = useRef(0);
  const config = getCurrencyConfiguration<CardanoCoinConfig>(currency.id);
  const limit = getPoolPageSize(currency);

  useEffect(() => {
    let cancelled = false;
    generation.current++;
    isPaginationDisabled.current = false;
    setPools([]);
    setIsSearching(true);
    pageNo.current = 1;

    const delayDebounceFn = setTimeout(
      () => {
        fetchPoolList(config, searchQuery, pageNo.current, limit)
          .then((apiRes: APIGetPoolList) => {
            if (cancelled) return;
            setPools([...apiRes.pools]);
            if (searchQuery && apiRes.pools.length < limit) {
              isPaginationDisabled.current = true;
            }
          })
          .finally(() => {
            if (!cancelled) setIsSearching(false);
          });
      },
      searchQuery ? 500 : 0,
    );

    return () => {
      cancelled = true;
      clearTimeout(delayDebounceFn);
    };
  }, [searchQuery, currency.id, limit]); // oxlint-disable-line react-hooks/exhaustive-deps

  const onScrollEndReached = () => {
    if (isPaginationDisabled.current) return;
    setIsPaginating(true);
    pageNo.current++;
    const requestedIn = generation.current;

    fetchPoolList(config, searchQuery, pageNo.current, limit)
      .then((apiRes: APIGetPoolList) => {
        if (requestedIn !== generation.current) return;
        setPools(currentPools => {
          return [...currentPools, ...apiRes.pools];
        });
      })
      .finally(() => {
        setIsPaginating(false);
      });
  };

  return {
    pools,
    searchQuery,
    setSearchQuery,
    onScrollEndReached,
    isSearching,
    isPaginating,
  };
}

/**
 * The registered name of a DRep, once looked up. It is undefined while the lookup runs, when the
 * DRep has no name and when the lookup fails.
 */
export function useDRepName(
  currency: CryptoCurrency,
  dRepId: string | undefined,
): string | undefined {
  const [found, setFound] = useState<{ currencyId: string; dRepId: string; name?: string }>();

  useEffect(() => {
    if (!dRepId) return;
    let cancelled = false;
    getDRep(currency, dRepId)
      .then(dRep => {
        if (!cancelled) setFound({ currencyId: currency.id, dRepId, name: dRep?.name });
      })
      .catch(error => {
        if (!cancelled) setFound(undefined);
        log("cardano", `DRep name lookup failed: ${String(error)}`);
      });
    return () => {
      cancelled = true;
    };
  }, [currency, dRepId]);

  return found?.currencyId === currency.id && found.dRepId === dRepId ? found.name : undefined;
}

const DREP_SEARCH_DEBOUNCE_MS = 500;

type DRepListState = {
  /** The currency and search the rows belong to. */
  key: string;
  dReps: DRep[];
  /** The page to ask for next, or again after an error. */
  pageNo: number;
  status: "loading" | "idle" | "error" | "complete";
};

const firstPage = (key: string): DRepListState => ({
  key,
  dReps: [],
  pageNo: 1,
  status: "loading",
});

function addPage(list: DRepListState, { dReps, nextPageNo }: DRepPage): DRepListState {
  // A DRep that registers meanwhile shifts the pages, so one can repeat rows of the last.
  const byId = new Map([...list.dReps, ...dReps].map(dRep => [dRep.dRepId, dRep]));
  const updated = { ...list, dReps: [...byId.values()] };

  if (nextPageNo === undefined) return { ...updated, status: "complete" };
  const hasNewRow = byId.size > list.dReps.length;
  return { ...updated, pageNo: nextPageNo, status: hasNewRow ? "idle" : "loading" };
}

/** The DReps that can be chosen, page by page. `search` is a name or a complete DRep ID. */
export function useDRepList(currency: CryptoCurrency): {
  dReps: DRep[];
  search: string;
  setSearch: (search: string) => void;
  isLoading: boolean;
  /** The last page asked for failed; the rows loaded before it stay. */
  hasError: boolean;
  canLoadMore: boolean;
  loadMore: () => void;
  retry: () => void;
} {
  const [search, setSearch] = useState("");
  const typedQuery = search.trim();
  const query = useDebounce(typedQuery, DREP_SEARCH_DEBOUNCE_MS);
  const key = `${currency.id}:${query}`;
  const [list, setList] = useState(() => firstPage(key));
  if (list.key !== key) setList(firstPage(key));
  const { pageNo, status } = list;

  useEffect(() => {
    if (status !== "loading") return;
    let cancelled = false;
    const update = (change: (current: DRepListState) => DRepListState) => {
      if (!cancelled) setList(current => (current.key === key ? change(current) : current));
    };

    listDReps(currency, { search: query, pageNo })
      .then(page => update(current => addPage(current, page)))
      .catch(error => {
        log("cardano", `DRep list failed: ${String(error)}`);
        const failedPageNo = error instanceof CardanoDRepListError ? error.pageNo : pageNo;
        update(current => ({ ...current, pageNo: failedPageNo, status: "error" }));
      });
    return () => {
      cancelled = true;
    };
  }, [currency, key, pageNo, query, status]);

  const loadFrom = useCallback(
    (expected: DRepListState["status"]) =>
      setList(stored =>
        stored.key === key && stored.status === expected
          ? { ...stored, status: "loading" }
          : stored,
      ),
    [key],
  );
  const loadMore = useCallback(() => loadFrom("idle"), [loadFrom]);
  const retry = useCallback(() => loadFrom("error"), [loadFrom]);

  const isTyping = typedQuery !== query;

  return {
    dReps: isTyping ? [] : list.dReps,
    search,
    setSearch,
    isLoading: isTyping || status === "loading",
    hasError: !isTyping && status === "error",
    canLoadMore: !isTyping && status === "idle",
    loadMore,
    retry,
  };
}

const CLAIM_SYNC_TIMEOUT_MS = 60_000;

export type ClaimRejectionSyncStatus = "syncing" | "succeeded" | "failed";

type ClaimSyncRun = {
  rejection: Error | undefined;
  attempt: number;
  pass: 1 | 2;
  status: ClaimRejectionSyncStatus;
};

const firstPass = (rejection: Error | undefined, attempt = 0): ClaimSyncRun => ({
  rejection,
  attempt,
  pass: 1,
  status: "syncing",
});

/**
 * Syncs the account after the network rejected a claim, so that it can be rebuilt. It does nothing
 * while `rejection` is undefined.
 *
 * It syncs twice: a sync joins one already in flight, which may hold data from before the rejection,
 * so only the second is sure to have started after it.
 */
export function useClaimRejectionSync({
  accountId,
  lastSyncDate,
  rejection,
}: {
  accountId: AnyAccountId;
  lastSyncDate: Date;
  rejection: Error | undefined;
}): { status: ClaimRejectionSyncStatus; retry: () => void } {
  const sync = useBridgeSync();
  const syncState = useAccountSyncState({ accountId });
  const [run, setRun] = useState(() => firstPass(rejection));
  if (run.rejection !== rejection) setRun(firstPass(rejection));
  const request = useRef<{ run: ClaimSyncRun; before: SyncState; lastSyncDate: Date }>(undefined);
  const { attempt } = run;

  useEffect(() => {
    if (!rejection) return;
    const timeout = setTimeout(
      () =>
        setRun(current =>
          current.status === "syncing" ? { ...current, status: "failed" } : current,
        ),
      CLAIM_SYNC_TIMEOUT_MS,
    );
    return () => clearTimeout(timeout);
  }, [rejection, attempt]);

  useEffect(() => {
    if (!run.rejection || run.status !== "syncing") return;
    const sent = request.current;
    if (sent?.run !== run) {
      // BridgeSync drops a request for an account that is syncing.
      if (syncState.pending) return;
      request.current = { run, before: syncState, lastSyncDate };
      sync({
        type: "SYNC_ONE_ACCOUNT",
        accountId,
        priority: 100,
        reason: "claim-rejected",
      });
      return;
    }
    // Each sync sets a new state object, even one too short to be seen as pending.
    if (syncState.pending || syncState === sent.before) return;
    // A cancelled sync ends without an error and keeps the same date object.
    const isStale = run.pass === 2 && lastSyncDate === sent.lastSyncDate;
    if (syncState.error || isStale) setRun({ ...run, status: "failed" });
    else if (run.pass === 1) setRun({ ...run, pass: 2 });
    else setRun({ ...run, status: "succeeded" });
  }, [accountId, lastSyncDate, run, sync, syncState]);

  const retry = useCallback(
    () => setRun(current => firstPass(current.rejection, current.attempt + 1)),
    [],
  );

  return { status: run.status, retry };
}
