import type { DebugMenuViewProps } from "../../components/DebugMenu/DebugMenuView.types";
import { toMenuRow } from "../../components/DebugMenu/debugMenuRows";
import { DEBUG_TEST_IDS } from "../../components/DebugMenu/debugTestIds";
import { useDebugLabels } from "../../copy/useDebugLabels";
import { useOpenDebugNode } from "../../hooks/useOpenDebugNode";
import { getVisibleSections } from "../../logic/debugCatalogQueries";
import type { DebugHubProps } from "./DebugHub.types";

export function useDebugHubViewModel({
  platform,
  port,
  testID = DEBUG_TEST_IDS.hub,
}: DebugHubProps): DebugMenuViewProps {
  const { sectionTitle } = useDebugLabels();
  const openNode = useOpenDebugNode(platform, port.navigation);

  return {
    rows: getVisibleSections(platform).map(section =>
      toMenuRow(section, { title: sectionTitle(section.id) }, () => openNode(section.id)),
    ),
    testID,
  };
}
