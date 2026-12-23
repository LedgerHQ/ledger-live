import type { ToolId } from "@devtools/registry";
import { isSameNavigation } from "./isSameNavigation";
import type { WorkspaceNavigationHistory } from "./types";
import {
  workspaceNavigationSlice,
  type WorkspaceNavigationState,
} from "./workspaceNavigationSlice";

const { actions, reducer } = workspaceNavigationSlice;

export type WorkspaceNavigationEvent = Parameters<typeof reducer>[1];

export type WorkspaceNavigationTransition = Readonly<{
  next: WorkspaceNavigationState;
  history: WorkspaceNavigationHistory;
}>;

const EVENTS_PUSHING_A_NEW_ACTIVE_TOOL = new Set<string>([actions.open.type, actions.focus.type]);

/** `undefined` when the event changes nothing. */
export function navigationTransition(
  state: WorkspaceNavigationState,
  event: WorkspaceNavigationEvent,
): WorkspaceNavigationTransition | undefined {
  const next = reducer(state, event);
  if (isSameNavigation(state, next)) return undefined;
  const swapsPanes = next.active === state.split;
  const pushesNewActiveTool =
    EVENTS_PUSHING_A_NEW_ACTIVE_TOOL.has(event.type) && next.active !== state.active && !swapsPanes;
  return { next, history: pushesNewActiveTool ? "push" : "replace" };
}

export const navigationEvents = {
  open: actions.open,
  openInSplit: (id: ToolId) => actions.open(id, { split: true }),
  close: actions.close,
  focus: actions.focus,
  toggleSplit: actions.toggleSplit,
  closeSplit: actions.closeSplit,
};
