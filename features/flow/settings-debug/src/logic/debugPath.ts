import type { DebugPlatform } from "../model/debugVocabulary";
import { isOpenableMenu } from "./debugCatalogQueries";
import type { DebugResolvedDestination } from "./resolveDestination";

const DEBUG_PATH_ROOT = "debug";

type DebugPathDestination = Extract<DebugResolvedDestination, { kind: "hub" | "menu" }>;

export function toDebugPath(destination: DebugPathDestination): string {
  return destination.kind === "menu"
    ? `${DEBUG_PATH_ROOT}/${destination.section}`
    : DEBUG_PATH_ROOT;
}

export function parseDebugPath(subPath: string, platform: DebugPlatform): DebugPathDestination {
  const [, section] = subPath.split("/");
  return isOpenableMenu(section, platform) ? { kind: "menu", section } : { kind: "hub" };
}
