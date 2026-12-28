import React from "react";
import {
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-react";
import { CryptoAssetIcon } from "../CryptoAssetIcon/CryptoAssetIcon";
import type { AssetSettingsListProps } from "./AssetSettingsList.types";

export function AssetSettingsList({ assets, onSelectAsset, testID }: AssetSettingsListProps) {
  return (
    <div className="flex max-h-[400px] flex-col overflow-y-auto" data-testid={testID}>
      {assets.map(asset => (
        <ListItem
          key={asset.id}
          className="shrink-0"
          data-testid={`asset-settings-${asset.id}`}
          onClick={() => onSelectAsset(asset.id)}
        >
          <ListItemLeading>
            <CryptoAssetIcon id={asset.id} ticker={asset.ticker} />
            <ListItemContent>
              <ListItemTitle>{asset.name}</ListItemTitle>
            </ListItemContent>
          </ListItemLeading>
        </ListItem>
      ))}
    </div>
  );
}
