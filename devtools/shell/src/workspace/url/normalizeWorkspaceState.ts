import type { ToolId } from "@devtools/registry";
import type { WorkspaceNavigationState } from "../state/workspaceNavigationSlice";

export type KnownTools = Readonly<{ has: (id: ToolId) => boolean }>;

export function normalizeWorkspaceState(
  state: WorkspaceNavigationState,
  knownTools: KnownTools,
): WorkspaceNavigationState {
  const known = (id?: ToolId) => (id !== undefined && knownTools.has(id) ? id : undefined);

  const knownActive = known(state.active);
  const knownTabs = [...new Set(state.tabs.filter(id => knownTools.has(id)))];
  const tabs =
    knownActive && !knownTabs.includes(knownActive) ? [...knownTabs, knownActive] : knownTabs;

  const knownSplit = known(state.split);
  const openSplit = knownSplit && tabs.includes(knownSplit) ? knownSplit : undefined;
  const active = knownActive ?? tabs.find(id => id !== openSplit) ?? openSplit;
  const split = openSplit === active ? undefined : openSplit;

  return { tabs, ...(active && { active }), ...(split && { split }) };
}
