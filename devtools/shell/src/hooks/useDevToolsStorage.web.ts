import { useEffect, useState } from "react";
import type { ToolId } from "@devtools/registry";
import { STORAGE_KEY, serialize, deserialize, addToRecent } from "../utils/devToolsStorageUtils";

function readRecentToolIds(): ToolId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (deserialize(raw).recentToolIds ?? []) : [];
  } catch {
    return [];
  }
}

export function useDevToolsStorage(activeToolId: ToolId | undefined): { recentToolIds: ToolId[] } {
  const [recentToolIds, setRecentToolIds] = useState(readRecentToolIds);

  useEffect(() => {
    if (!activeToolId) return;
    const next = addToRecent(readRecentToolIds(), activeToolId);
    setRecentToolIds(next);
    try {
      localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: next }));
    } catch {
      // ignore
    }
  }, [activeToolId]);

  return { recentToolIds };
}
