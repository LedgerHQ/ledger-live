import type { FeatureId, Features, PartialFeatures } from "@shared/feature-flags";
import { useCallback, useMemo, useState } from "react";

export const SORT_CATEGORIES = ["name", "overridden", "enabled"] as const;
export type SortCategory = (typeof SORT_CATEGORIES)[number];

export type SortDirection = "asc" | "desc";

export interface SortFlagState {
  sortedFlagIds: FeatureId[];
  category: SortCategory;
  direction: SortDirection;
  setSort: (category: SortCategory, direction: SortDirection) => void;
}

export interface SortFlagProps {
  flagIds: FeatureId[];
  resolved: Features;
  overrides: PartialFeatures;
}

export function useSortFlag({ flagIds, resolved, overrides }: SortFlagProps): SortFlagState {
  const [category, setCategory] = useState<SortCategory>("name");
  const [direction, setDirection] = useState<SortDirection>("asc");

  const setSort = useCallback((nextCategory: SortCategory, nextDirection: SortDirection) => {
    setCategory(nextCategory);
    setDirection(nextDirection);
  }, []);

  const sortedFlagIds = useMemo(() => {
    const comparators: Record<SortCategory, (a: FeatureId, b: FeatureId) => number> = {
      name: (a, b) => a.localeCompare(b),
      overridden: (a, b) => Number(!!overrides[b]) - Number(!!overrides[a]) || a.localeCompare(b),
      enabled: (a, b) =>
        Number(resolved[b].enabled) - Number(resolved[a].enabled) || a.localeCompare(b),
    };

    const base = comparators[category];
    const compare = direction === "asc" ? base : (a: FeatureId, b: FeatureId) => base(b, a);

    return [...flagIds].sort(compare);
  }, [flagIds, category, direction, resolved, overrides]);

  return {
    sortedFlagIds,
    category,
    direction,
    setSort,
  };
}
