import { useCallback, useMemo, useState } from "react";
import type { AnalyticsConsoleViewProps } from "./AnalyticsConsoleView";
import type { ConsolePosition, ConsoleVisibility, SourceFilter } from "./types";
import useAnalyticsEventsLog from "./useAnalyticsEventsLog";
import { filterAnalyticsEvents } from "./filterEvents";

export function useAnalyticsConsoleViewModel(): AnalyticsConsoleViewProps {
  const [position, setPosition] = useState<ConsolePosition>("right");
  const [visibility, setVisibility] = useState<ConsoleVisibility>("transparent");
  const [showExtraProps, setShowExtraProps] = useState(false);
  const [hideSyncEvents, setHideSyncEvents] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");

  const { items, clearItems } = useAnalyticsEventsLog();

  const filteredItems = useMemo(
    () => filterAnalyticsEvents(items, { hideSyncEvents, searchQuery, sourceFilter }),
    [items, hideSyncEvents, searchQuery, sourceFilter],
  );

  const onToggleVisibility = useCallback(() => {
    setVisibility(current => {
      switch (current) {
        case "hidden":
          return "transparent";
        case "transparent":
          return "opaque";
        case "opaque":
        default:
          return "hidden";
      }
    });
  }, []);

  const onTogglePosition = useCallback(() => {
    setPosition(current => (current === "left" ? "right" : "left"));
  }, []);

  const onClearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  return {
    position,
    visibility,
    showExtraProps,
    hideSyncEvents,
    searchQuery,
    sourceFilter,
    filteredItems,
    totalCount: items.length,
    setShowExtraProps,
    setHideSyncEvents,
    setSearchQuery,
    setSourceFilter,
    onClearSearch,
    onClearEvents: clearItems,
    onToggleVisibility,
    onTogglePosition,
  };
}
