import React from "react";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { ActivationEntryViewModel } from "./useActivationEntryViewModel";

export function ActivationEntryView({
  visible,
  label,
  onPress,
}: Readonly<ActivationEntryViewModel>) {
  if (!visible) return null;
  return (
    <Box lx={{ paddingHorizontal: "s16" }}>
      <Button
        appearance="base"
        size="md"
        onPress={onPress}
        testID="zcash-enable-private-balance-button"
      >
        {label}
      </Button>
    </Box>
  );
}
