export const DEBUG_TEST_IDS = {
  hub: "settings-debug",
  sectionMenu: (section: string) => `settings-debug-${section}`,
  node: (kind: "section" | "entry", id: string) => `settings-debug-${kind}-${id}`,
  tile: (id: string) => `settings-debug-tile-${id}`,
  toolPage: (id: string) => `settings-debug-tool-${id}`,
  lottie: "settings-debug-lottie",
  search: "settings-debug-search",
  searchEmpty: "settings-debug-search-empty",
  layout: "settings-debug-layout",
  layoutGrid: "settings-debug-layout-grid",
  layoutList: "settings-debug-layout-list",
} as const;
