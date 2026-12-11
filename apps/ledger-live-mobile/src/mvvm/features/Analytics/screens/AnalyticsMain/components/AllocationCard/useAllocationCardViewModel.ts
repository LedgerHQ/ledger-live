import { useCallback, useMemo } from "react";
import { track } from "@shared/analytics";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { useGroupedDonutSeries } from "LLM/features/Analytics/hooks/useGroupedDonutSeries";
import { useNonBlacklistedDistribution } from "~/hooks/useNonBlacklistedDistribution";
import { buildAllocationSegments } from "./utils/buildAllocationSegments";
import type { AllocationCardViewModelResult } from "./types";

export function useAllocationCardViewModel(
  screenName: string,
  onPress: () => void,
): AllocationCardViewModelResult {
  const { theme } = useTheme();
  const distribution = useNonBlacklistedDistribution({
    showEmptyAccounts: true,
    hideEmptyTokenAccount: true,
  });
  const surfaceColor = theme.colors.bg.surface;

  const assetSegments = useMemo(
    () => buildAllocationSegments(distribution, surfaceColor),
    [distribution, surfaceColor],
  );
  const { segments } = useGroupedDonutSeries(assetSegments);

  const goToAnalyticsAllocations = useCallback(() => {
    track("analytics_clicked", { analytics: "Allocations", page: screenName });
    onPress();
  }, [onPress, screenName]);

  return { segments, assetsCount: distribution.length, onPress: goToAnalyticsAllocations };
}
