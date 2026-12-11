import type { DistributionItem } from "@ledgerhq/types-live";
import type { DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";
import { getCurrencyColor } from "@ledgerhq/live-common/currencies/index";
import { ensureContrast } from "~/colors";

export function buildAllocationSegments(
  distribution: readonly DistributionItem[],
  backgroundColor: string,
): DonutSegment[] {
  return distribution.map(({ currency, distribution: share }) => ({
    id: currency.id,
    label: currency.ticker,
    value: share,
    color: ensureContrast(getCurrencyColor(currency), backgroundColor),
  }));
}
