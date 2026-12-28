import { Box, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import type { FlagFilter } from "../../types";

export interface FlagCountIndicatorProps {
  readonly filteredCount: number;
  readonly counts: Record<FlagFilter, number>;
}

export function FlagCountIndicator({ filteredCount, counts }: FlagCountIndicatorProps) {
  return (
    <Box lx={{ flexDirection: "row", gap: "s6", alignItems: "center" }}>
      <Text typography="body2" lx={{ color: "base" }}>
        {filteredCount} of {counts.all}
      </Text>
      {counts.overridden > 0 && (
        <Tag size="sm" appearance="accent-subtle" label={`${counts.overridden} overridden`} />
      )}
    </Box>
  );
}
