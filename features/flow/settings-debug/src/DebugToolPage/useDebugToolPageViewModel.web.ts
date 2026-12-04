import { useCallback } from "react";
import { DEBUG_TEST_IDS } from "../components/DebugMenu/debugTestIds";
import { useDebugLabels } from "../copy/useDebugLabels";
import { getSectionOfEntry } from "../logic/debugCatalogQueries";
import { HUB_DESTINATION } from "../logic/resolveDestination";
import type { DebugToolPageProps, DebugToolPageViewProps } from "./DebugToolPage.types";

export function useDebugToolPageViewModel({
  tool,
  navigation,
  children,
  testID = DEBUG_TEST_IDS.toolPage(tool),
}: DebugToolPageProps): DebugToolPageViewProps {
  const { entryTitle, back } = useDebugLabels();
  const section = getSectionOfEntry(tool);

  const onBack = useCallback(
    () => navigation.open(section ? { kind: "menu", section } : HUB_DESTINATION),
    [navigation, section],
  );

  return { header: { title: entryTitle(tool), backLabel: back, onBack }, children, testID };
}
