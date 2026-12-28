import React from "react";
import type { AnalyticsConsoleViewProps } from "./AnalyticsConsoleView.types";
import { ConsoleActions } from "./components/ConsoleActions";
import { ConsoleHeader } from "./components/ConsoleHeader";
import { EventList } from "./components/EventList";

export function AnalyticsConsoleView({
  position,
  visibility,
  showExtraProps,
  hideSyncEvents,
  searchQuery,
  sourceFilter,
  filteredItems,
  totalCount,
  testID,
  setShowExtraProps,
  setHideSyncEvents,
  setSearchQuery,
  setSourceFilter,
  onClearSearch,
  onClearEvents,
  onToggleVisibility,
  onTogglePosition,
}: AnalyticsConsoleViewProps) {
  const positionClass = position === "left" ? "start-10 flex-row-reverse" : "end-10 flex-row";
  const hiddenClass = visibility === "hidden" ? "invisible" : "";
  const interactivityClass =
    visibility === "opaque" ? "pointer-events-auto" : "pointer-events-none opacity-60";

  return (
    <div className="pointer-events-none fixed inset-y-0 start-0 z-150" data-testid={testID}>
      <div className={`pointer-events-none fixed top-[60px] bottom-10 flex gap-8 ${positionClass}`}>
        <div
          className={`flex w-320 flex-col overflow-hidden rounded-lg border border-muted-subtle bg-canvas-sheet drop-shadow-lg ${hiddenClass} ${interactivityClass}`}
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

          <EventList
            items={filteredItems}
            totalCount={totalCount}
            showExtraProps={showExtraProps}
          />
        </div>

        <ConsoleActions
          position={position}
          onTogglePosition={onTogglePosition}
          onToggleVisibility={onToggleVisibility}
        />
      </div>
    </div>
  );
}
