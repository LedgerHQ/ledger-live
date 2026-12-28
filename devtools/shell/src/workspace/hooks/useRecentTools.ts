import type { ToolId } from "@devtools/registry";
import { addToRecent } from "../../utils/devToolsStorageUtils";
import { recentToolIdsStore } from "../../utils/storedToolIds";

export const addRecentTool = (id: ToolId) => recentToolIdsStore.change(ids => addToRecent(ids, id));

/**
 * The tools opened last in the workspace, most recent first, kept in devtools storage. A recent
 * tool that leaves the catalog stays stored, so it comes back with the tool.
 */
export function useRecentTools() {
  return { recentToolIds: recentToolIdsStore.useStoredToolIds() };
}
