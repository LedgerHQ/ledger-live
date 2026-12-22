import React from "react";
import {
  Box,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-rnative";
import { CryptoAssetIcon } from "../CryptoAssetIcon/CryptoAssetIcon";
import type { AssetSettingsListProps } from "./AssetSettingsList.types";

export function AssetSettingsList({ assets, onSelectAsset, testID }: AssetSettingsListProps) {
  return (
    <Box testID={testID}>
      {assets.map(asset => (
        <ListItem
          key={asset.id}
          onPress={() => onSelectAsset(asset.id)}
          testID={`asset-settings-${asset.id}`}
        >
          <ListItemLeading>
            <CryptoAssetIcon id={asset.id} ticker={asset.ticker} />
            <ListItemContent>
              <ListItemTitle>{asset.name}</ListItemTitle>
            </ListItemContent>
          </ListItemLeading>
        </ListItem>
      ))}
    </Box>
  );
}
