export type { WorkspaceNavigationState } from "./workspaceNavigationSlice";

export type WorkspaceNavigationHistory = "push" | "replace";

export type WorkspaceNavigationChange = Readonly<{ history: WorkspaceNavigationHistory }>;
