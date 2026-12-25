import { useMemo } from "react";
import type { FlagFilter } from "../../types";
import { FILTERS } from "../../hooks/useFeatureFlagsFilters";
import type { SortCategory, SortDirection } from "../../hooks";
import type {
  FilterOption,
  SortOption,
  SortOptionKey,
  ToolBarInput,
  ToolBarViewProps,
} from "./types";

const SORT_OPTIONS: readonly SortOption[] = [
  { key: "name-asc", category: "name", direction: "asc", label: "Name (A→Z)" },
  { key: "name-desc", category: "name", direction: "desc", label: "Name (Z→A)" },
  { key: "overridden-asc", category: "overridden", direction: "asc", label: "Overridden first" },
  { key: "overridden-desc", category: "overridden", direction: "desc", label: "Overridden last" },
  { key: "enabled-asc", category: "enabled", direction: "asc", label: "Enabled first" },
  { key: "enabled-desc", category: "enabled", direction: "desc", label: "Disabled first" },
];

function getSortOptionKey(category: SortCategory, direction: SortDirection): SortOptionKey {
  return `${category}-${direction}`;
}

const FILTER_LABELS: Record<FlagFilter, string> = {
  all: "All",
  enabled: "On",
  disabled: "Off",
  overridden: "Overridden",
};

const FILTER_LABELS_SHORT: Record<FlagFilter, string> = {
  all: "All",
  enabled: "On",
  disabled: "Off",
  overridden: "Over",
};

export function useToolBarViewModel({ filters, sort, actions }: ToolBarInput): ToolBarViewProps {
  const { search, setSearch, filter, setFilter, counts } = filters;
  const { category, direction, setSort } = sort;
  const { clearAllOverrides, exportOverrides, importOverrides } = actions;

  const filterOptions = useMemo<FilterOption[]>(
    () =>
      FILTERS.map(value => ({
        value,
        label: FILTER_LABELS[value],
        labelShort: FILTER_LABELS_SHORT[value],
        count: counts[value],
      })),
    [counts],
  );

  const sortValue = getSortOptionKey(category, direction);
  const sortLabel = SORT_OPTIONS.find(option => option.key === sortValue)?.label ?? "Sort";

  return {
    search,
    onSearchChange: e => setSearch(e.target.value),
    filter,
    onFilterChange: value => setFilter(value),
    filterOptions,
    sortLabel,
    sortValue,
    sortOptions: SORT_OPTIONS,
    onSortChange: value => {
      const selected = SORT_OPTIONS.find(option => option.key === value);
      if (selected) {
        setSort(selected.category, selected.direction);
      }
    },
    onExport: exportOverrides,
    onImport: importOverrides,
    onClearAll: clearAllOverrides,
  };
}
