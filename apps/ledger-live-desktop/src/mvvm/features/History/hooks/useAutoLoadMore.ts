import { useEffect, useState } from "react";
import type { OperationsPagination } from "../types";

export const MAX_LOADS_WITHOUT_NEW_ROWS = 5;

export function useAutoLoadMore(
  pagination: OperationsPagination | undefined,
  { wanted, itemCount }: Readonly<{ wanted: boolean; itemCount: number }>,
): boolean {
  const [budget, setBudget] = useState({ itemCount, loadsWithoutNewRows: 0 });
  if (budget.itemCount !== itemCount) setBudget({ itemCount, loadsWithoutNewRows: 0 });

  const loadingMore = pagination?.loadingMore ?? false;
  const loadMore = pagination?.loadMore;
  const shouldLoad =
    loadMore !== undefined &&
    (pagination?.hasMore ?? false) &&
    wanted &&
    budget.loadsWithoutNewRows < MAX_LOADS_WITHOUT_NEW_ROWS;

  useEffect(() => {
    if (!loadMore || !shouldLoad || loadingMore) return;
    const itemCountBeforeLoad = itemCount;
    void loadMore().finally(() =>
      setBudget(current =>
        current.itemCount === itemCountBeforeLoad
          ? { ...current, loadsWithoutNewRows: current.loadsWithoutNewRows + 1 }
          : current,
      ),
    );
  }, [itemCount, loadMore, loadingMore, shouldLoad]);

  return shouldLoad || loadingMore;
}
