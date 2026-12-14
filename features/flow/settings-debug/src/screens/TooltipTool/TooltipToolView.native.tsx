import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import type { useTooltipToolViewModel } from "./useTooltipToolViewModel";

export function TooltipToolView({
  title,
  tooltipLabel,
}: Readonly<ReturnType<typeof useTooltipToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <Text typography="heading4SemiBold" lx={{ color: "base" }}>
        {title}
      </Text>
      <Box lx={{ flexDirection: "row", alignItems: "center" }}>{tooltipLabel}</Box>
    </Box>
  );
}
