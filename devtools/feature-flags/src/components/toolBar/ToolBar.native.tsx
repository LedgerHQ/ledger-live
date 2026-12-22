import { Box, Divider } from "@ledgerhq/lumen-ui-rnative";
import type { FlagFilter } from "../../types";
import type { SortCategory, SortDirection } from "../../hooks";
import { SearchFlag } from "../searchFlag/SearchFlag";
import { FilterFlagControl } from "../filterFlagControl/FilterFlagControl";
import { FlagCountIndicator } from "../flagCountIndicator/FlagCountIndicator";
import { SortButton } from "../SortButton/SortButton";
import { FirebaseProjectTag } from "../firebaseProjectTag/FirebaseProjectTag";

export interface ToolBarProps {
  readonly search: string;
  readonly setSearch: (search: string) => void;
  readonly filter: FlagFilter;
  readonly setFilter: (filter: string) => void;
  readonly counts: Record<FlagFilter, number>;
  readonly filteredCount: number;
  readonly category: SortCategory;
  readonly direction: SortDirection;
  readonly setSort: (category: SortCategory, direction: SortDirection) => void;
  readonly firebaseProject?: string;
}

export function ToolBar({
  search,
  setSearch,
  filter,
  setFilter,
  counts,
  filteredCount,
  category,
  direction,
  setSort,
  firebaseProject,
}: ToolBarProps) {
  return (
    <Box lx={{ paddingHorizontal: "s12", paddingVertical: "s16", gap: "s16" }}>
      <FirebaseProjectTag project={firebaseProject} />
      <SearchFlag search={search} setSearch={setSearch} />
      <FilterFlagControl filter={filter} setFilter={setFilter} />
      <Box
        lx={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "s4",
        }}
      >
        <Box lx={{ flexShrink: 1 }}>
          <FlagCountIndicator filteredCount={filteredCount} counts={counts} />
        </Box>
        <SortButton category={category} direction={direction} setSort={setSort} />
      </Box>
      <Divider />
    </Box>
  );
}
