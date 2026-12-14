import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { PostOnboardingTool } from "@features/flow-settings-debug";
import { SettingsScrollView } from "@features/flow-settings/native";
import { usePostOnboardingToolAdapter } from "./usePostOnboardingToolAdapter";

export function PostOnboardingToolScreen() {
  const port = usePostOnboardingToolAdapter();
  return (
    <SettingsScrollView>
      <Box lx={{ paddingHorizontal: "s8" }}>
        <PostOnboardingTool port={port} />
      </Box>
    </SettingsScrollView>
  );
}
