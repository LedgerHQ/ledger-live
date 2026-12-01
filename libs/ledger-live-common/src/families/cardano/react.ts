import { useEffect, useRef, useState } from "react";
import { fetchPoolList } from "@ledgerhq/coin-cardano/api/getPools";
import { APIGetPoolList, StakePool } from "@ledgerhq/coin-cardano/api/api-types";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { CardanoCoinConfig } from "@ledgerhq/coin-cardano/config";
import { getCurrencyConfiguration } from "../../config";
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
