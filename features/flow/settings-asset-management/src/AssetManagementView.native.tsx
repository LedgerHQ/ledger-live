import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { SettingsRow } from "@features/flow-settings";
import type { AssetManagementViewProps } from "./AssetManagement.types";
import { AssetManagementRowIcon } from "./components/AssetManagementRowIcon/AssetManagementRowIcon";

export function AssetManagementView({ rows, testID }: AssetManagementViewProps) {
  return (
    <>
      <TrackScreen category="Settings" name="Asset Management" />
      <Box lx={{ gap: "s12", paddingTop: "s16" }} testID={testID}>
        {rows.map(({ id, ...row }) => (
          <SettingsRow key={id} {...row} icon={<AssetManagementRowIcon id={id} />} />
        ))}
      </Box>
    </>
  );
}
