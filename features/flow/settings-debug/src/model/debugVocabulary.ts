export const DEBUG_PLATFORMS = ["mobile", "desktop"] as const;

export type DebugPlatform = (typeof DEBUG_PLATFORMS)[number];

export type DebugTag = "device" | "network" | "qa" | "destructive" | "storage" | "ui";

export type SettingsDebugRowId = "userId" | "analyticsConsole" | "themeToggle";
