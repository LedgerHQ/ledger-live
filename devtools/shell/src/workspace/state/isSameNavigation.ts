import type { WorkspaceNavigationState } from "./workspaceNavigationSlice";

export const isSameNavigation = (a: WorkspaceNavigationState, b: WorkspaceNavigationState) =>
  a.active === b.active &&
  a.split === b.split &&
  a.tabs.length === b.tabs.length &&
  a.tabs.every((id, index) => id === b.tabs[index]);
