import type { ToolId } from "@devtools/registry";

export const STORAGE_KEY = "devtools:state";

export const MAX_RECENT_TOOLS = 4;

export type DevToolsPersistedState = {
  recentToolIds?: ToolId[];
  pinnedToolIds?: ToolId[];
};

const ID_LIST_FIELDS = ["recentToolIds", "pinnedToolIds"] as const;

export type ToolIdsField = (typeof ID_LIST_FIELDS)[number];

const toolIdsOf = (value: unknown): ToolId[] | undefined =>
  Array.isArray(value) ? value.filter((id): id is ToolId => typeof id === "string") : undefined;

export function serialize(state: DevToolsPersistedState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string): DevToolsPersistedState {
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null) return {};

  const result: DevToolsPersistedState = {};

  for (const field of ID_LIST_FIELDS) {
    const ids = toolIdsOf(Reflect.get(parsed, field));
    if (ids) result[field] = ids;
  }

  return result;
}

/** The stored state as written, `null` when there is none or storage is unavailable. */
export function readRawDevToolsState(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** The stored state, empty when there is none or it cannot be parsed. */
export function parseDevToolsState(raw: string | null): DevToolsPersistedState {
  if (!raw) return {};
  try {
    return deserialize(raw);
  } catch {
    return {};
  }
}

export function readDevToolsState(): DevToolsPersistedState {
  return parseDevToolsState(readRawDevToolsState());
}

/** Write `patch` over the stored state, keeping the fields it does not set; `false` when storage refuses it. */
export function updateDevToolsState(patch: DevToolsPersistedState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, serialize({ ...readDevToolsState(), ...patch }));
    return true;
  } catch {
    return false;
  }
}

export function addToRecent(recentToolIds: readonly ToolId[], toolId: ToolId): readonly ToolId[] {
  if (recentToolIds[0] === toolId) return recentToolIds;
  return [toolId, ...recentToolIds.filter(id => id !== toolId)].slice(0, MAX_RECENT_TOOLS);
}
