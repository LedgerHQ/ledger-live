import { useCallback, useState } from "react";
import type { ConsolePosition, ConsoleVisibility } from "./types";

export function useAnalyticsConsoleViewModel() {
  const [position, setPosition] = useState<ConsolePosition>("right");
  const [visibility, setVisibility] = useState<ConsoleVisibility>("transparent");
  const [showExtraProps, setShowExtraProps] = useState(false);
  const [hideSyncEvents, setHideSyncEvents] = useState(false);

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

  return {
    position,
    visibility,
    showExtraProps,
    hideSyncEvents,
    setShowExtraProps,
    setHideSyncEvents,
    onToggleVisibility,
    onTogglePosition,
  };
}
