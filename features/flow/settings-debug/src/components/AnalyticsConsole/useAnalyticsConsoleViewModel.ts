import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnalyticsConsoleProps } from "./AnalyticsConsole.types";
import type {
  AnalyticsConsoleViewProps,
  ConsolePosition,
  ConsoleVisibility,
  SourceFilter,
} from "./AnalyticsConsoleView.types";
import { filterAnalyticsEvents } from "./filterEvents";
import { useAnalyticsEventsLog } from "./useAnalyticsEventsLog";

const VISIBILITY_TOAST_DURATION_MS = 2000;

export function useAnalyticsConsoleViewModel({
  subscribeWalletAppEvents,
  trackingEnabled,
  trackingDisabledReason,
  limit,
  testID,
}: AnalyticsConsoleProps): AnalyticsConsoleViewProps {
  const [position, setPosition] = useState<ConsolePosition>("right");
  const [visibility, setVisibility] = useState<ConsoleVisibility>("transparent");
  const [showVisibilityPill, setShowVisibilityPill] = useState(false);
  const [showExtraProps, setShowExtraProps] = useState(false);
  const [hideSyncEvents, setHideSyncEvents] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const visibilityPillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (visibilityPillTimerRef.current) {
        clearTimeout(visibilityPillTimerRef.current);
      }
    };
  }, []);

  const flashVisibilityPill = useCallback(() => {
    setShowVisibilityPill(true);
    if (visibilityPillTimerRef.current) {
      clearTimeout(visibilityPillTimerRef.current);
    }
    visibilityPillTimerRef.current = setTimeout(() => {
      setShowVisibilityPill(false);
    }, VISIBILITY_TOAST_DURATION_MS);
  }, []);

  const { items, clearItems } = useAnalyticsEventsLog({ limit, subscribeWalletAppEvents });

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
    flashVisibilityPill();
  }, [flashVisibilityPill]);

  const onCloseConsole = useCallback(() => {
    setVisibility("transparent");
    flashVisibilityPill();
  }, [flashVisibilityPill]);

  const onTogglePosition = useCallback(() => {
    setPosition(current => (current === "left" ? "right" : "left"));
  }, []);

  const onClearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  return {
    position,
    visibility,
    showVisibilityPill,
    showExtraProps,
    hideSyncEvents,
    searchQuery,
    sourceFilter,
    filteredItems,
    totalCount: items.length,
    trackingEnabled,
    trackingDisabledReason,
    testID,
    setShowExtraProps,
    setHideSyncEvents,
    setSearchQuery,
    setSourceFilter,
    onClearSearch,
    onClearEvents: clearItems,
    onToggleVisibility,
    onCloseConsole,
    onTogglePosition,
  };
}
