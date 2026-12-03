import React from "react";
import { Box, Skeleton } from "@ledgerhq/lumen-ui-rnative";

const PLACEHOLDER_ROWS = [0, 1, 2];

export function LoadingState() {
  return (
    <Box lx={{ gap: "s8", padding: "s16" }} testID="agent-intent-loading">
      {PLACEHOLDER_ROWS.map(row => (
        <Skeleton key={row} component="list-item" />
      ))}
    </Box>
  );
}
