import { createSessionState } from "../../utils/sessionState";

const sidebarCollapsed = createSessionState(false);

export const resetSessionSidebarCollapsed = sidebarCollapsed.reset;

/** Whether the workspace sidebar was last collapsed in this app session. */
export const useSessionSidebarCollapsed = sidebarCollapsed.useSessionState;
