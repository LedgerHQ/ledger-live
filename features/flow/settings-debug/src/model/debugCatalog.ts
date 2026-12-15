import { DEBUG_NODES } from "./debugNodes";
import { DEBUG_PLATFORMS, type DebugPlatform, type SettingsDebugRowId } from "./debugVocabulary";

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
]);

const MOBILE_ONLY = ["mobile"] as const satisfies readonly DebugPlatform[];
const DESKTOP_ONLY = ["desktop"] as const satisfies readonly DebugPlatform[];

export const SETTINGS_DEBUG_ROWS = {
  userId: { section: "information", icon: "IdCard", platforms: DEBUG_PLATFORMS },
  jsEngine: { section: "information", icon: "Code", platforms: DEBUG_PLATFORMS },
  resetOnboardingState: { section: "configuration", icon: "Refresh", platforms: MOBILE_ONLY },
  skipOnboarding: { section: "configuration", icon: "Compass", platforms: MOBILE_ONLY },
  analyticsConsole: { section: "configuration", icon: "Chart1", platforms: DEBUG_PLATFORMS },
  themeToggle: { section: "configuration", icon: "Theme", platforms: DEBUG_PLATFORMS },
  recoverDeeplinks: { section: "configuration", icon: "ShieldCheck", platforms: DEBUG_PLATFORMS },
  restoreSettings: { section: "debugging", icon: "Settings", platforms: DEBUG_PLATFORMS },
  forgetDevices: { section: "debugging", icon: "Devices", platforms: DEBUG_PLATFORMS },
  extendedAccountSearch: { section: "configuration", icon: "Wallet", platforms: DESKTOP_ONLY },
  forceProvider: { section: "configuration", icon: "Servers", platforms: DEBUG_PLATFORMS },
  eip1559MinimumFeesGate: { section: "configuration", icon: "Coins", platforms: DEBUG_PLATFORMS },
  eip1559PriorityFeeLowerGate: {
    section: "configuration",
    icon: "Coins",
    platforms: DEBUG_PLATFORMS,
  },
  eip1559BaseFeeMultiplier: { section: "configuration", icon: "Coins", platforms: DEBUG_PLATFORMS },
  networkLogs: { section: "configuration", icon: "ListEye", platforms: DEBUG_PLATFORMS },
  mockServerTransport: { section: "connectivity", icon: "Servers", platforms: DEBUG_PLATFORMS },
  hideExperimentalHeader: { section: "configuration", icon: "Tools", platforms: MOBILE_ONLY },
  jsThreadMonitor: { section: "performance", icon: "SpeedFast", platforms: MOBILE_ONLY },
} as const satisfies Record<
  SettingsDebugRowId,
  { section: DebugSectionId; icon: string; platforms: readonly DebugPlatform[] }
>;

export type DebugIconKey =
  | DebugNode["icon"]
  | (typeof SETTINGS_DEBUG_ROWS)[SettingsDebugRowId]["icon"];
