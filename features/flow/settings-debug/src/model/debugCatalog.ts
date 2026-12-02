import { DEBUG_NODES } from "./debugNodes";
import type { DebugPlatform, SettingsDebugRowId } from "./debugVocabulary";

export type DebugNode = (typeof DEBUG_NODES)[number];
export type DebugSectionNode = Extract<DebugNode, { kind: "section" }>;
export type DebugEntryNode = Extract<DebugNode, { kind: "entry" }>;

export type DebugSectionId = DebugSectionNode["id"];
export type DebugEntryId = DebugEntryNode["id"];

export type DebugScreenId<Platform extends DebugPlatform = DebugPlatform> =
  DebugEntryNode extends infer Entry
    ? Entry extends DebugEntryNode
      ? Platform extends Entry["platforms"][number]
        ? Entry["id"]
        : never
      : never
    : never;

export const DEBUG_SECTIONS: readonly DebugSectionNode[] = DEBUG_NODES.filter(
  (node): node is DebugSectionNode => node.kind === "section",
);

export const DEBUG_ENTRIES: readonly DebugEntryNode[] = DEBUG_NODES.filter(
  (node): node is DebugEntryNode => node.kind === "entry",
);

export const LEGACY_MENU_ENTRIES: ReadonlySet<string> = new Set<DebugEntryId>([
  "moreFeatures",
  "moreConfiguration",
  "moreGenerators",
]);

export const SETTINGS_DEBUG_ROWS = {
  userId: { section: "information", icon: "IdCard" },
  jsEngine: { section: "information", icon: "Code" },
  analyticsConsole: { section: "configuration", icon: "Chart1" },
  themeToggle: { section: "configuration", icon: "Theme" },
  recoverDeeplinks: { section: "configuration", icon: "ShieldCheck" },
  mockServerTransport: { section: "connectivity", icon: "Servers" },
} as const satisfies Record<SettingsDebugRowId, { section: DebugSectionId; icon: string }>;

export type DebugIconKey =
  | DebugNode["icon"]
  | (typeof SETTINGS_DEBUG_ROWS)[SettingsDebugRowId]["icon"];
