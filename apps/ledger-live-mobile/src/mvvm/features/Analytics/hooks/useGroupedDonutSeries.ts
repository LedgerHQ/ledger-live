import { useDonutSeries } from "@ledgerhq/lumen-ui-rnative/visualization";
import type { DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";
import { useTranslation } from "~/context/Locale";

export const OTHER_SEGMENT_ID = "others";

const MIN_SEGMENT_SHARE = 0.001;

export function useGroupedDonutSeries(
  segments: DonutSegment[],
  maxSegments = Math.max(segments.length, 1),
) {
  const { t } = useTranslation();

  return useDonutSeries(segments, {
    groupBelowShare: MIN_SEGMENT_SHARE,
    maxSegments,
    other: { id: OTHER_SEGMENT_ID, label: t("analyticsAllocation.allocation.other") },
  });
}
