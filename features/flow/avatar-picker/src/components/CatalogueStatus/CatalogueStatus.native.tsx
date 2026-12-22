import React from "react";
import { Box, Button, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import type { CatalogueStatusProps } from "./CatalogueStatus.types";

export function CatalogueStatus({
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  onRetry,
}: CatalogueStatusProps) {
  if (status === "loading") {
    return (
      <Box
        lx={{ alignItems: "center", alignSelf: "stretch" }}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={loadingLabel}
        accessibilityState={{ busy: true }}
        testID="avatar-picker-spinner"
      >
        <Spinner size={32} />
      </Box>
    );
  }

  return (
    <Box lx={{ alignItems: "center", gap: "s16", alignSelf: "stretch" }}>
      <Text
        typography="body2"
        lx={{ color: "muted", textAlign: "center" }}
        testID="avatar-picker-status"
      >
        {errorLabel}
      </Text>
      <Button appearance="gray" size="md" onPress={onRetry} testID="avatar-picker-retry">
        {retryLabel}
      </Button>
    </Box>
  );
}
