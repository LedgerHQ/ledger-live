import { useCallback } from "react";
import { resolveDestination } from "../logic/resolveDestination";
import type { DebugPlatform } from "../model/debugVocabulary";
import type { DebugNavigationPort } from "../ports";

export function useOpenDebugNode(platform: DebugPlatform, navigation: DebugNavigationPort) {
  const { open } = navigation;
  return useCallback(
    (nodeId: string) => {
      const destination = resolveDestination(nodeId, platform);
      if (destination) open(destination);
    },
    [platform, open],
  );
}
