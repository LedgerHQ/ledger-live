import React from "react";
import { Banner, Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { SettingsScrollView } from "@features/flow-settings/native";

export default function DebugPlayground() {
  return (
    <SettingsScrollView>
      <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
        <Banner
          appearance="info"
          title="Convenience screen for testing purposes, please leave empty when committing."
        />
        <Button appearance="base" isFull>
          Action
        </Button>
      </Box>
    </SettingsScrollView>
  );
}
