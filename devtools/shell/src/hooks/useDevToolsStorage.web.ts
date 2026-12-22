import { useEffect, useState } from "react";
import type { ToolId } from "@devtools/registry";
import { addToRecent, readDevToolsState, updateDevToolsState } from "../utils/devToolsStorageUtils";

const readRecentToolIds = (): readonly ToolId[] => readDevToolsState().recentToolIds ?? [];

export function useDevToolsStorage(activeToolId: ToolId | undefined): {
  recentToolIds: readonly ToolId[];
} {
  const [recentToolIds, setRecentToolIds] = useState(readRecentToolIds);

  useEffect(() => {
    if (!activeToolId) return;
    const next = addToRecent(readRecentToolIds(), activeToolId);
    setRecentToolIds(next);
    updateDevToolsState({ recentToolIds: [...next] });
  }, [activeToolId]);

  return { recentToolIds };
}
