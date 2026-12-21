import { useMemo, useReducer } from "react";
import type { ToolId } from "@devtools/registry";
import {
  workspaceNavigationInitialState,
  workspaceNavigationSlice,
  type WorkspaceNavigationState,
} from "../state/workspaceNavigationSlice";

const { actions, reducer } = workspaceNavigationSlice;

/** The workspace's open tools, held in memory: no store, the URL takes over later. */
export function useWorkspaceNavigation(
  initialState: WorkspaceNavigationState = workspaceNavigationInitialState,
) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handlers = useMemo(
    () => ({
      open: (...args: Parameters<typeof actions.open>) => dispatch(actions.open(...args)),
      close: (id: ToolId) => dispatch(actions.close(id)),
      focus: (id: ToolId) => dispatch(actions.focus(id)),
      toggleSplit: () => dispatch(actions.toggleSplit()),
      closeSplit: () => dispatch(actions.closeSplit()),
    }),
    [],
  );

  return { ...state, ...handlers };
}
