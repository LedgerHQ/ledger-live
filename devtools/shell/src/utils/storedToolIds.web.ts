import { useSyncExternalStore } from "react";
import type { ToolId } from "@devtools/registry";
import {
  STORAGE_KEY,
  parseDevToolsState,
  readRawDevToolsState,
  updateDevToolsState,
  type ToolIdsField,
} from "./devToolsStorageUtils";

const NO_TOOL_IDS: readonly ToolId[] = [];

const sameToolIds = (a: readonly ToolId[], b: readonly ToolId[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/**
 * A list of tool ids kept in one field of devtools storage, shared by every component and tab
 * that reads it. When storage refuses a write, the change still holds for the session.
 */
function createStoredToolIds(field: ToolIdsField) {
  const listeners = new Set<() => void>();
  let cached: { raw: string | null; toolIds: readonly ToolId[] } = {
    raw: null,
    toolIds: NO_TOOL_IDS,
  };

  /** The same list, by reference, until its content changes, so React re-renders only then. */
  function read(): readonly ToolId[] {
    const raw = readRawDevToolsState();
    if (raw === cached.raw) return cached.toolIds;
    const toolIds = parseDevToolsState(raw)[field] ?? NO_TOOL_IDS;
    cached = { raw, toolIds: sameToolIds(toolIds, cached.toolIds) ? cached.toolIds : toolIds };
    return cached.toolIds;
  }

  function subscribe(listener: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  function change(update: (toolIds: readonly ToolId[]) => readonly ToolId[]) {
    const current = read();
    const next = update(current);
    if (next === current) return;
    const saved = updateDevToolsState({ [field]: [...next] });
    cached = { raw: saved ? readRawDevToolsState() : cached.raw, toolIds: next };
    for (const listener of listeners) listener();
  }

  const useStoredToolIds = () => useSyncExternalStore(subscribe, read);

  return { useStoredToolIds, read, change };
}

export const pinnedToolIdsStore = createStoredToolIds("pinnedToolIds");

export const recentToolIdsStore = createStoredToolIds("recentToolIds");
