import React from "react";
import { VideosTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useVideosToolAdapter } from "./useVideosToolAdapter";

export function VideosToolScreen() {
  return (
    <SettingsScrollView>
      <VideosTool {...useVideosToolAdapter()} />
    </SettingsScrollView>
  );
}
