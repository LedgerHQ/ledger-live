import { useMemo, useReducer } from "react";
import type { ToolId } from "@devtools/registry";
import {
  workspaceNavigationInitialState,
  workspaceNavigationSlice,
  type WorkspaceNavigationState,
} from "../state/workspaceNavigationSlice";
import { addRecentTool } from "./useRecentTools";

const { actions, reducer } = workspaceNavigationSlice;

/**
 * The workspace's open tools, held in memory until the URL takes over. Every tool opened, in the
 * main pane or in split, joins the recent tools.
 */
export function useWorkspaceNavigation(
  initialState: WorkspaceNavigationState = workspaceNavigationInitialState,
) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handlers = useMemo(() => {
    const open = (...args: Parameters<typeof actions.open>) => {
      addRecentTool(args[0]);
      dispatch(actions.open(...args));
    };
    return {
      open,
      openInSplit: (id: ToolId) => open(id, { split: true }),
      close: (id: ToolId) => dispatch(actions.close(id)),
      focus: (id: ToolId) => dispatch(actions.focus(id)),
      toggleSplit: () => dispatch(actions.toggleSplit()),
      closeSplit: () => dispatch(actions.closeSplit()),
    };
  }, []);

  return { ...state, ...handlers };
}
