import { cn } from "@ledgerhq/lumen-design-core/cn";
import { SearchInput, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import type { FlagFilter } from "../../types";
import { SortMenu } from "./SortMenu";
import { ActionsMenu } from "./ActionsMenu";
import { useToolBarViewModel } from "./useToolBarViewModel";
import type { ToolBarInput, ToolBarViewProps } from "./types";

const COUNT_COLOR: Record<FlagFilter, string> = {
  all: "text-muted",
  enabled: "text-success",
  disabled: "text-muted",
  overridden: "text-active",
};

function ToolBarView({
  search,
  onSearchChange,
  filter,
  onFilterChange,
  filterOptions,
  sortLabel,
  sortValue,
  sortOptions,
  onSortChange,
  onExport,
  onImport,
  onClearAll,
}: ToolBarViewProps) {
  return (
    <div className="flex flex-col gap-16 p-16 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-wrap items-center justify-between gap-16 xl:contents">
        <SearchInput
          className="order-1 min-w-0 flex-1 xl:max-w-320"
          placeholder="Search flags..."
          value={search}
          onChange={onSearchChange}
        />
        <div className="order-2 flex items-center gap-8 xl:order-3">
          <SortMenu
            label={sortLabel}
            value={sortValue}
            options={sortOptions}
            onChange={onSortChange}
          />
          <ActionsMenu onExport={onExport} onImport={onImport} onClearAll={onClearAll} />
        </div>
      </div>
      <SegmentedControl
        className="self-start xl:order-2 xl:self-center"
        selectedValue={filter}
        onSelectedChange={onFilterChange}
        tabLayout="fit"
      >
        {filterOptions.map(option => (
          <SegmentedControlButton
            key={option.value}
            value={option.value}
            className="px-8 sm:px-16"
            trailingContent={
              /* Counts are dropped below sm to keep the control from overflowing the panel. */
              <span
                className={cn(
                  "body-3 tabular-nums max-sm:hidden",
                  option.count > 0 ? COUNT_COLOR[option.value] : "text-muted",
                )}
              >
                {option.count}
              </span>
            }
          >
            <span className="lg:hidden">{option.labelShort}</span>
            <span className="max-lg:hidden">{option.label}</span>
          </SegmentedControlButton>
        ))}
      </SegmentedControl>
    </div>
  );
}

export function ToolBar(props: ToolBarInput) {
  return <ToolBarView {...useToolBarViewModel(props)} />;
}
