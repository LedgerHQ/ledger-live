import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { SettingsRow } from "@features/flow-settings";
import type { AssetManagementViewProps } from "./AssetManagement.types";
import { AssetManagementRowIcon } from "./components/AssetManagementRowIcon/AssetManagementRowIcon";
import { withCryptoAssetIcons } from "./components/CryptoAssetIcon/withCryptoAssetIcons";
import { HiddenTokensSheet } from "./components/HiddenTokensSheet/HiddenTokensSheet";

export function AssetManagementView({ rows, hiddenTokens, testID }: AssetManagementViewProps) {
  return (
    <>
      <TrackScreen category="Settings" name="Asset Management" />
      <Box lx={{ gap: "s12", paddingTop: "s16" }} testID={testID}>
        {rows.map(withCryptoAssetIcons).map(({ id, ...row }) => (
          <SettingsRow key={id} {...row} icon={<AssetManagementRowIcon id={id} />} />
        ))}
      </Box>
      <HiddenTokensSheet sheet={hiddenTokens} />
    </>
  );
}
