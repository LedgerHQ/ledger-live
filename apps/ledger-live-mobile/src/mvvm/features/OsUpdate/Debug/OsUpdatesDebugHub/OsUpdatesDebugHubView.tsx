import React from "react";
import { Eye, Nano } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow } from "@features/flow-settings";
import { SettingsScrollView } from "@features/flow-settings/native";
import type { OsUpdatesDebugHubViewModel } from "./useOsUpdatesDebugHubViewModel";

export function OsUpdatesDebugHubView({
  onOpenGallery,
  onOpenLiveFlow,
}: Readonly<OsUpdatesDebugHubViewModel>) {
  return (
    <SettingsScrollView>
      <SettingsRow
        title="Screen gallery"
        description="Every screen and sheet with fake data. No device needed"
        icon={<Eye size={24} color="base" />}
        trailing={{ type: "chevron", onSelect: onOpenGallery }}
      />
      <SettingsRow
        title="Live flow"
        description="Run the real update on a connected device"
        icon={<Nano size={24} color="base" />}
        trailing={{ type: "chevron", onSelect: onOpenLiveFlow }}
      />
    </SettingsScrollView>
  );
}
