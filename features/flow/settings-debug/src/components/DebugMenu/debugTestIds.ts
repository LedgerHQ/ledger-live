export const DEBUG_TEST_IDS = {
  hub: "settings-debug",
  sectionMenu: (section: string) => `settings-debug-${section}`,
  node: (kind: "section" | "entry", id: string) => `settings-debug-${kind}-${id}`,
} as const;
