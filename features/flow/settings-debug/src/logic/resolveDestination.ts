import type { DebugScreenId, DebugSectionId } from "../model/debugCatalog";
import type { DebugPlatform } from "../model/debugVocabulary";
import { findDebugNode, isAvailableOn } from "./debugCatalogQueries";

export type DebugResolvedDestination =
  | Readonly<{ kind: "hub" }>
  | Readonly<{ kind: "menu"; section: DebugSectionId }>
  | Readonly<{ kind: "screen"; screen: DebugScreenId }>;

export const HUB_DESTINATION: DebugResolvedDestination = { kind: "hub" };

/** Follows redirects; the visited set stops a loop. */
export function resolveDestination(
  nodeId: string,
  platform: DebugPlatform,
): DebugResolvedDestination | undefined {
  const visited = new Set<string>();
  let node = findDebugNode(nodeId);

  while (node && !visited.has(node.id)) {
    visited.add(node.id);

    if (node.destination.kind === "redirect") {
      node = findDebugNode(node.destination.to);
    } else if (node.kind === "section") {
      return { kind: "menu", section: node.id };
    } else {
      return isAvailableOn(node, platform) ? { kind: "screen", screen: node.id } : undefined;
    }
  }

  return undefined;
}
