import React from "react";
import {
  Coins,
  CoinsEye,
  EyeCross,
  Maths,
  CheckmarkCircle,
  TransferHorizontal,
} from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AssetManagementRowIconProps } from "./AssetManagementRowIcon.types";

const ICON_SIZE = 24;

export function AssetManagementRowIcon({ id }: AssetManagementRowIconProps) {
  switch (id) {
    case "hideEmptyTokenAccounts":
      return <CoinsEye size={ICON_SIZE} />;
    case "filterTokenOperationsZeroAmount":
      return <TransferHorizontal size={ICON_SIZE} />;
    case "hiddenTokens":
      return <EyeCross size={ICON_SIZE} />;
    case "cryptoAssets":
      return <Coins size={ICON_SIZE} />;
    case "cryptoAssetConfirmations":
      return <CheckmarkCircle size={ICON_SIZE} />;
    case "cryptoAssetUnit":
      return <Maths size={ICON_SIZE} />;
  }
}
