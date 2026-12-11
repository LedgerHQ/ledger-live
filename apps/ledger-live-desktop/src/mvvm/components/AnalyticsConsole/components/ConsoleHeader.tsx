import React from "react";
import {
  Divider,
  IconButton,
  SearchInput,
  Switch,
  Tag,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-react";
import { Information, Trash } from "@ledgerhq/lumen-ui-react/symbols";
import type { SourceFilter } from "../types";
import { SourceFilterBar } from "./SourceFilterBar";

type ConsoleHeaderProps = {
  filteredCount: number;
  totalCount: number;
  searchQuery: string;
  sourceFilter: SourceFilter;
  showExtraProps: boolean;
  hideSyncEvents: boolean;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onSourceFilterChange: (filter: SourceFilter) => void;
  onShowExtraPropsChange: (checked: boolean) => void;
  onHideSyncEventsChange: (checked: boolean) => void;
  onClearEvents: () => void;
};

export const ConsoleHeader: React.FC<ConsoleHeaderProps> = ({
  filteredCount,
  totalCount,
  searchQuery,
  sourceFilter,
  showExtraProps,
  hideSyncEvents,
  onSearchChange,
  onClearSearch,
  onSourceFilterChange,
  onShowExtraPropsChange,
  onHideSyncEventsChange,
  onClearEvents,
}) => (
  <div className="flex shrink-0 flex-col gap-8 px-10 pt-10 pb-8">
    <div className="flex items-center justify-between gap-8">
      <div className="flex items-center gap-6">
        <span className="body-2-semi-bold text-base">Analytics</span>
        <Tag
          size="sm"
          appearance="gray"
          label={
            filteredCount === totalCount ? String(totalCount) : `${filteredCount}/${totalCount}`
          }
        />
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <IconButton
            appearance="no-background"
            size="xs"
            icon={Trash}
            aria-label="Clear events"
            disabled={totalCount === 0}
            onClick={onClearEvents}
          />
        </TooltipTrigger>
        <TooltipContent>
          <p>Clear events</p>
        </TooltipContent>
      </Tooltip>
    </div>

    <SearchInput
      placeholder="Search event name or properties..."
      value={searchQuery}
      onChange={e => onSearchChange(e.target.value)}
      onKeyDown={e => {
        if (e.key === "Escape" && searchQuery) {
          onClearSearch();
        }
      }}
      onClear={onClearSearch}
    />

    <SourceFilterBar value={sourceFilter} onChange={onSourceFilterChange} />

    <div className="flex items-center justify-between gap-8">
      <label className="flex cursor-pointer items-center gap-6">
        <Switch
          size="sm"
          aria-label="Show extra properties"
          selected={showExtraProps}
          onChange={onShowExtraPropsChange}
        />
        <span className="body-4 text-muted">Extra props</span>
      </label>
      <div className="flex items-center gap-4">
        <label className="flex cursor-pointer items-center gap-6">
          <Switch
            size="sm"
            aria-label="Hide Sync events"
            selected={hideSyncEvents}
            onChange={onHideSyncEventsChange}
          />
          <span className="body-4 text-muted">Hide Sync</span>
        </label>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Hide Sync info"
              className="inline-flex cursor-pointer text-muted"
            >
              <Information size={16} />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Hide events whose name starts with &quot;Sync&quot;</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>

    <Divider />
  </div>
);
