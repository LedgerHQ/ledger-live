import React from "react";
import { Banner, Box, Button, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import type { useStorageMigrationToolViewModel } from "./useStorageMigrationToolViewModel";

export function StorageMigrationToolView({
  summary,
  migrationLabel,
  migrationStatus,
  statusAppearance,
  actions,
}: Readonly<ReturnType<typeof useStorageMigrationToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s24" }}>
      <Banner appearance="info" title={summary} />
      <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
        <Text typography="body2" lx={{ color: "base" }}>
          {migrationLabel}
        </Text>
        <Tag size="sm" appearance={statusAppearance} label={migrationStatus} />
      </Box>
      {actions.map(({ id, helper, button, disabled, onPress }) => (
        <Box key={id} lx={{ gap: "s12" }}>
          <Text typography="body2" lx={{ color: "muted" }}>
            {helper}
          </Text>
          <Button appearance="base" isFull disabled={disabled} onPress={onPress}>
            {button}
          </Button>
        </Box>
      ))}
    </Box>
  );
}
