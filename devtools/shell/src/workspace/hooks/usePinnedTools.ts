import { useCallback } from "react";
import type { ToolId } from "@devtools/registry";
import { pinnedToolIdsStore } from "../../utils/storedToolIds";

const withPin = (ids: readonly ToolId[], id: ToolId) => (ids.includes(id) ? ids : [...ids, id]);

const withoutPin = (ids: readonly ToolId[], id: ToolId) =>
  ids.includes(id) ? ids.filter(pinned => pinned !== id) : ids;

const pin = (id: ToolId) => pinnedToolIdsStore.change(ids => withPin(ids, id));

const unpin = (id: ToolId) => pinnedToolIdsStore.change(ids => withoutPin(ids, id));

const togglePin = (id: ToolId) =>
  pinnedToolIdsStore.change(ids => (ids.includes(id) ? withoutPin(ids, id) : withPin(ids, id)));

/**
 * The tools pinned in the workspace, in pin order, kept in devtools storage. A pinned tool that
 * leaves the catalog stays stored, so its pin comes back with the tool.
 */
export function usePinnedTools() {
  const pinnedToolIds = pinnedToolIdsStore.useStoredToolIds();
  const isPinned = useCallback((id: ToolId) => pinnedToolIds.includes(id), [pinnedToolIds]);
  return { pinnedToolIds, pin, unpin, togglePin, isPinned };
}
