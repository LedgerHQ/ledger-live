import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import type { useTermsOfUseToolViewModel } from "./useTermsOfUseToolViewModel";

export function TermsOfUseToolView({
  description,
  reset,
  onReset,
  termsOfUseUpdate,
}: Readonly<ReturnType<typeof useTermsOfUseToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <Text typography="body1" lx={{ color: "base" }}>
        {description}
      </Text>
      <Button appearance="base" isFull onPress={onReset}>
        {reset}
      </Button>
      {termsOfUseUpdate}
    </Box>
  );
}
