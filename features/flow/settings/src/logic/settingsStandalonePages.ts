/** Pages that live outside the section tabs. Each one is a flow package of its own. */
export const SETTINGS_STANDALONE_PAGES = ["help"] as const;

export type SettingsStandalonePage = (typeof SETTINGS_STANDALONE_PAGES)[number];
