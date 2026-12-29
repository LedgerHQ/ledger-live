import { parseWorkspaceSearch, toWorkspaceSearch } from "./workspaceSearch";

const HOST_PARAM = "host";

export function readHostParam(search: string): string | undefined {
  return new URLSearchParams(search).get(HOST_PARAM) || undefined;
}

/** Sets or removes `host`, keeping the open tools and every other param. */
export function withHostParam(search: string, host: string | undefined): string {
  const params = new URLSearchParams(search);
  if (host) params.set(HOST_PARAM, host);
  else params.delete(HOST_PARAM);
  return toWorkspaceSearch(parseWorkspaceSearch(search), params);
}
