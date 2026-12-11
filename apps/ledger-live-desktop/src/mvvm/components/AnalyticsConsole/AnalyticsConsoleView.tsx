import React from "react";
import { cn } from "LLD/utils/cn";
import EventList from "./EventList";
import { ConsoleHeader } from "./components/ConsoleHeader";
import { ConsoleActions } from "./components/ConsoleActions";
import type {
  ConsolePosition,
  ConsoleVisibility,
  LoggableEventRenderable,
  SourceFilter,
} from "./types";

export type AnalyticsConsoleViewProps = {
  position: ConsolePosition;
  visibility: ConsoleVisibility;
  showExtraProps: boolean;
  hideSyncEvents: boolean;
  searchQuery: string;
  sourceFilter: SourceFilter;
  filteredItems: LoggableEventRenderable[];
  totalCount: number;
  setShowExtraProps: (checked: boolean) => void;
  setHideSyncEvents: (checked: boolean) => void;
  setSearchQuery: (value: string) => void;
  setSourceFilter: (filter: SourceFilter) => void;
  onClearSearch: () => void;
  onClearEvents: () => void;
  onToggleVisibility: () => void;
  onTogglePosition: () => void;
};

export const AnalyticsConsoleView: React.FC<AnalyticsConsoleViewProps> = ({
  position,
  visibility,
  showExtraProps,
  hideSyncEvents,
  searchQuery,
  sourceFilter,
  filteredItems,
  totalCount,
  setShowExtraProps,
  setHideSyncEvents,
  setSearchQuery,
  setSourceFilter,
  onClearSearch,
  onClearEvents,
  onToggleVisibility,
  onTogglePosition,
}) => (
  <div className="pointer-events-none fixed inset-y-0 start-0 z-100">
    <div
      className={cn(
        "pointer-events-none fixed top-[60px] bottom-10 flex gap-8",
        position === "left" ? "start-10 flex-row-reverse" : "end-10 flex-row",
      )}
    >
      <div
        className={cn(
          "flex w-320 flex-col overflow-hidden rounded-lg border border-muted-subtle bg-canvas-sheet drop-shadow-lg",
          visibility === "hidden" && "invisible",
          visibility === "opaque" ? "pointer-events-auto" : "pointer-events-none opacity-60",
        )}
      >
        {visibility === "opaque" ? (
          <ConsoleHeader
            filteredCount={filteredItems.length}
            totalCount={totalCount}
            searchQuery={searchQuery}
            sourceFilter={sourceFilter}
            showExtraProps={showExtraProps}
            hideSyncEvents={hideSyncEvents}
            onSearchChange={setSearchQuery}
            onClearSearch={onClearSearch}
            onSourceFilterChange={setSourceFilter}
            onShowExtraPropsChange={setShowExtraProps}
            onHideSyncEventsChange={setHideSyncEvents}
            onClearEvents={onClearEvents}
          />
        ) : null}

        <EventList items={filteredItems} showExtraProps={showExtraProps} />
      </div>

      <ConsoleActions
        position={position}
        onTogglePosition={onTogglePosition}
        onToggleVisibility={onToggleVisibility}
      />
    </div>
  </div>
);
