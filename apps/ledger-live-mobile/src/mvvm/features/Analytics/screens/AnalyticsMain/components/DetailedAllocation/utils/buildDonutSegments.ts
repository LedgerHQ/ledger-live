import type { DistributionItem } from "@ledgerhq/types-live";
import type { DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";
import { getCurrencyColor } from "@ledgerhq/live-common/currencies/index";

export function buildDonutSegments(distribution: readonly DistributionItem[]): DonutSegment[] {
  return distribution.map(({ currency, distribution: share }) => ({
    id: currency.id,
    label: currency.name,
    value: share,
    color: getCurrencyColor(currency),
  }));
}
