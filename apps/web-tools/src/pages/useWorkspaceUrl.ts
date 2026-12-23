import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  parseWorkspaceSearch,
  toWorkspaceSearch,
  withHostParam,
  type WorkspaceNavigationChange,
  type WorkspaceNavigationState,
} from "@devtools/shell/workspace/url";
import type { Device } from "@devtools/wire";

type WorkspaceUrlOptions = Readonly<{
  devices: readonly Device[];
  setWireTarget: (target: string | undefined) => void;
}>;

/**
 * The URL is the workspace's only state: its open tools, and as `host` the id of the app it
 * pairs with, such as `lld`. Picking an app in the settings pairs with it and writes its id.
 */
export function useWorkspaceUrl({ devices, setWireTarget }: WorkspaceUrlOptions) {
  const { search } = useLocation();
  const navigate = useNavigate();
  const navigation = useMemo(() => parseWorkspaceSearch(search), [search]);

  const onNavigationChange = useCallback(
    (next: WorkspaceNavigationState, { history }: WorkspaceNavigationChange) =>
      navigate({ search: toWorkspaceSearch(next, search) }, { replace: history === "replace" }),
    [navigate, search],
  );

  const setTarget = useCallback(
    (target: string | undefined) => {
      const appId = devices.find(device => device.id === target)?.appId;
      setWireTarget(target);
      navigate({ search: withHostParam(search, appId) }, { replace: true });
    },
    [devices, navigate, search, setWireTarget],
  );

  return { navigation, onNavigationChange, setTarget };
}
