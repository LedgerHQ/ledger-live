import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ToolId } from "@devtools/registry";

/** The open tools: `active` is always in `tabs`, `split` is in `tabs` and never equals `active`. */
export type WorkspaceNavigationState = Readonly<{
  tabs: readonly ToolId[];
  active?: ToolId;
  split?: ToolId;
}>;

export const workspaceNavigationInitialState: WorkspaceNavigationState = { tabs: [] };

const navigationOf = (
  tabs: readonly ToolId[],
  active?: ToolId,
  split?: ToolId,
): WorkspaceNavigationState => ({ tabs, ...(active && { active }), ...(split && { split }) });

const withTab = (tabs: readonly ToolId[], id: ToolId) => (tabs.includes(id) ? tabs : [...tabs, id]);

/** The tab after `id`, or before it when `id` is last, skipping `excluded`. */
function neighbourOf(tabs: readonly ToolId[], id: ToolId, excluded?: ToolId): ToolId | undefined {
  const index = tabs.indexOf(id);
  const isCandidate = (tab: ToolId) => tab !== excluded;
  return tabs.slice(index + 1).find(isCandidate) ?? tabs.slice(0, index).filter(isCandidate).at(-1);
}

function showInMain(state: WorkspaceNavigationState, id: ToolId): WorkspaceNavigationState {
  const tabs = withTab(state.tabs, id);
  if (id === state.split) return navigationOf(tabs, id, state.active);
  return navigationOf(tabs, id, state.split);
}

function showInSplit(state: WorkspaceNavigationState, id: ToolId): WorkspaceNavigationState {
  const tabs = withTab(state.tabs, id);
  if (!state.active) return navigationOf(tabs, id);
  if (id !== state.active) return navigationOf(tabs, state.active, id);
  if (state.split) return navigationOf(tabs, state.split, id);
  const neighbour = neighbourOf(tabs, id);
  return neighbour ? navigationOf(tabs, neighbour, id) : state;
}

export const workspaceNavigationSlice = createSlice({
  name: "workspaceNavigation",
  initialState: workspaceNavigationInitialState,
  reducers: {
    open: {
      reducer: (state, { payload: { id, split } }: PayloadAction<{ id: ToolId; split: boolean }>) =>
        split ? showInSplit(state, id) : showInMain(state, id),
      prepare: (id: ToolId, { split = false }: { split?: boolean } = {}) => ({
        payload: { id, split },
      }),
    },

    close: (state, { payload: id }: PayloadAction<ToolId>) => {
      const index = state.tabs.indexOf(id);
      if (index === -1) return state;
      const tabs = [...state.tabs.slice(0, index), ...state.tabs.slice(index + 1)];
      if (id === state.split) return navigationOf(tabs, state.active);
      if (id !== state.active) return navigationOf(tabs, state.active, state.split);
      const neighbour = neighbourOf(state.tabs, id, state.split);
      return neighbour
        ? navigationOf(tabs, neighbour, state.split)
        : navigationOf(tabs, state.split);
    },

    focus: (state, { payload: id }: PayloadAction<ToolId>) =>
      state.tabs.includes(id) ? showInMain(state, id) : state,

    toggleSplit: state => {
      if (state.split) return navigationOf(state.tabs, state.active);
      const split = state.active ? neighbourOf(state.tabs, state.active) : undefined;
      return split ? navigationOf(state.tabs, state.active, split) : state;
    },

    closeSplit: state => navigationOf(state.tabs, state.active),
  },
});
