import { createSessionState } from "../utils/sessionState";

export type ToolLayout = "list" | "grid";

const toolLayout = createSessionState<ToolLayout>("list");

export const resetSessionToolLayout = toolLayout.reset;

export function isToolLayout(value: string): value is ToolLayout {
  return value === "list" || value === "grid";
}

/** The tool layout last picked in this app session, shared by every DevTools of the session. */
export const useSessionToolLayout = toolLayout.useSessionState;
