export const DEBUG_TEST_IDS = {
  hub: "settings-debug",
  sectionMenu: (section: string) => `settings-debug-${section}`,
  node: (kind: "section" | "entry", id: string) => `settings-debug-${kind}-${id}`,
  search: "settings-debug-search",
  searchEmpty: "settings-debug-search-empty",
} as const;
