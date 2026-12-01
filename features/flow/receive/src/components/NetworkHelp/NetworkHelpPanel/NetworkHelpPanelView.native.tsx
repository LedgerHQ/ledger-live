import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import type { NetworkHelpPanelViewProps } from "./NetworkHelpPanelView.types";

export function NetworkHelpPanelView({ choose, testAmount }: NetworkHelpPanelViewProps) {
  return (
    <Box lx={{ gap: "s24" }} testID="receive-network-help">
      <Text typography="body1" lx={{ color: "base" }}>
        {choose}
      </Text>
      <Text typography="body1" lx={{ color: "base" }}>
        {testAmount}
      </Text>
    </Box>
  );
}
