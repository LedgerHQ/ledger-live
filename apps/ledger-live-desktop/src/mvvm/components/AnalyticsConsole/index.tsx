import React from "react";
import { Divider, IconButton, Switch } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft, ArrowRight, Chart5 } from "@ledgerhq/lumen-ui-react/symbols";
import { cn } from "LLD/utils/cn";
import EventList from "./EventList";
import { useAnalyticsConsoleViewModel } from "./useAnalyticsConsoleViewModel";

function AnalyticsConsole() {
  const {
    position,
    visibility,
    showExtraProps,
    hideSyncEvents,
    setShowExtraProps,
    setHideSyncEvents,
    onToggleVisibility,
    onTogglePosition,
  } = useAnalyticsConsoleViewModel();

  return (
    <div className="pointer-events-none fixed inset-y-0 start-0 z-[9999999999]">
      <div
        className={cn(
          "pointer-events-none fixed top-[60px] bottom-10 flex gap-8",
          position === "left" ? "start-10 flex-row-reverse" : "end-10 flex-row",
        )}
      >
        <div
          className={cn(
            "flex flex-col overflow-hidden rounded-lg border border-muted-subtle bg-canvas-sheet drop-shadow-lg",
            visibility === "hidden" && "invisible",
            visibility === "opaque" ? "pointer-events-auto" : "pointer-events-none opacity-60",
          )}
        >
          {visibility === "opaque" ? (
            <div className="flex shrink-0 flex-col gap-10 px-12 pt-12 pb-8">
              <div className="flex items-center justify-between gap-8">
                <span className="body-3 text-base">Show extra properties</span>
                <Switch
                  aria-label="Show extra properties"
                  selected={showExtraProps}
                  onChange={setShowExtraProps}
                />
              </div>
              <div className="flex items-center justify-between gap-8">
                <span className="body-3 text-base">Hide Sync* events</span>
                <Switch
                  aria-label="Hide Sync* events"
                  selected={hideSyncEvents}
                  onChange={setHideSyncEvents}
                />
              </div>
              <span className="body-4 text-muted">
                Click on an event to show its extra properties
              </span>
              <Divider />
            </div>
          ) : null}

          <div className="scrollbar-custom min-h-0 flex-1 overflow-y-auto">
            <EventList showExtraProps={showExtraProps} hideSyncEvents={hideSyncEvents} />
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col gap-4 self-end">
          <IconButton
            appearance="gray"
            size="xs"
            icon={position === "left" ? ArrowRight : ArrowLeft}
            aria-label="Toggle console position"
            onClick={onTogglePosition}
          />
          <IconButton
            appearance="gray"
            size="xs"
            icon={Chart5}
            aria-label="Toggle console visibility"
            onClick={onToggleVisibility}
          />
        </div>
      </div>
    </div>
  );
}

export default AnalyticsConsole;
