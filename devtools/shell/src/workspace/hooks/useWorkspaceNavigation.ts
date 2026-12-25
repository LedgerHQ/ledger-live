import { useMemo, useRef, useState } from "react";
import type { ToolId } from "@devtools/registry";
import {
  navigationEvents as events,
  navigationTransition,
  type WorkspaceNavigationEvent,
} from "../state/navigationTransition";
import type { WorkspaceNavigationChange } from "../state/types";
import {
  workspaceNavigationInitialState,
  type WorkspaceNavigationState,
} from "../state/workspaceNavigationSlice";
import { normalizeWorkspaceState, type KnownTools } from "../url";
import { addRecentTool } from "./useRecentTools";

const everyToolKnown: KnownTools = { has: () => true };

export type WorkspaceNavigationOptions = Readonly<{
  /** The host owns the state when set, for the hook's whole life: switching modes is not supported. */
  navigation?: WorkspaceNavigationState;
  /** The state the hook starts from when it owns the state. */
  defaultNavigation?: WorkspaceNavigationState;
  onNavigationChange?: (next: WorkspaceNavigationState, change: WorkspaceNavigationChange) => void;
  /** Keep it stable between renders. */
  knownTools?: KnownTools;
}>;

/** Normalizes on read, never reports it: the host's next change carries the normalized state. */
export function useWorkspaceNavigation({
  navigation,
  defaultNavigation = workspaceNavigationInitialState,
  onNavigationChange,
  knownTools = everyToolKnown,
}: WorkspaceNavigationOptions = {}) {
  const [ownState, setOwnState] = useState(defaultNavigation);
  const requested = navigation ?? ownState;
  const state = useMemo(
    () => normalizeWorkspaceState(requested, knownTools),
    [requested, knownTools],
  );

  const unrendered = useRef<{ after: WorkspaceNavigationState; next: WorkspaceNavigationState }>(
    undefined,
  );

  const send = (event: WorkspaceNavigationEvent) => {
    const latest = unrendered.current?.after === state ? unrendered.current.next : state;
    const transition = navigationTransition(latest, event);
    if (!transition) return false;
    unrendered.current = { after: state, next: transition.next };
    if (!navigation) setOwnState(transition.next);
    onNavigationChange?.(transition.next, { history: transition.history });
    return true;
  };

  const sendOpen = (event: WorkspaceNavigationEvent, id: ToolId) => {
    if (send(event)) addRecentTool(id);
  };

  return {
    ...state,
    open: (...args: Parameters<typeof events.open>) => sendOpen(events.open(...args), args[0]),
    openInSplit: (id: ToolId) => sendOpen(events.openInSplit(id), id),
    close: (id: ToolId) => send(events.close(id)),
    focus: (id: ToolId) => send(events.focus(id)),
    toggleSplit: () => send(events.toggleSplit()),
    closeSplit: () => send(events.closeSplit()),
  };
}
