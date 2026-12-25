import {
  workspaceNavigationInitialState,
  type WorkspaceNavigationState,
} from "../state/workspaceNavigationSlice";

type SearchField = Readonly<{
  param: string;
  read: (value: string) => Partial<WorkspaceNavigationState>;
  write: (state: WorkspaceNavigationState) => string | undefined;
}>;

const LIST_SEPARATOR = ",";

const SEARCH_FIELDS: readonly SearchField[] = [
  { param: "tool", read: active => ({ active }), write: ({ active }) => active },
  {
    param: "tabs",
    read: value => ({ tabs: value.split(LIST_SEPARATOR).filter(Boolean) }),
    write: ({ tabs }) => (tabs.length > 0 ? tabs.join(LIST_SEPARATOR) : undefined),
  },
  { param: "split", read: split => ({ split }), write: ({ split }) => split },
];

export function parseWorkspaceSearch(search: string | URLSearchParams): WorkspaceNavigationState {
  const params = new URLSearchParams(search);
  return SEARCH_FIELDS.reduce<WorkspaceNavigationState>((state, { param, read }) => {
    const value = params.get(param);
    return value ? { ...state, ...read(value) } : state;
  }, workspaceNavigationInitialState);
}

/** Keeps the params of `base` the workspace does not own, such as `host`. */
export function toWorkspaceSearch(
  state: WorkspaceNavigationState,
  base: string | URLSearchParams = "",
): string {
  const params = new URLSearchParams(base);
  for (const { param, write } of SEARCH_FIELDS) {
    params.delete(param);
    const value = write(state);
    if (value) params.set(param, value);
  }
  const search = params.toString().replaceAll("%2C", LIST_SEPARATOR);
  return search && `?${search}`;
}
