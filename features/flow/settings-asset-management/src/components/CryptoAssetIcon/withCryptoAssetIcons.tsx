import React from "react";
import type { AssetManagementRowViewProps } from "../../AssetManagement.types";
import { CryptoAssetIcon } from "./CryptoAssetIcon";

/** Puts the icon of each crypto asset before its option, in the list and on the closed select. */
export function withCryptoAssetIcons(
  row: AssetManagementRowViewProps,
): AssetManagementRowViewProps {
  if (row.id !== "cryptoAssets" || row.trailing?.type !== "select") return row;
  return {
    ...row,
    trailing: {
      ...row.trailing,
      options: row.trailing.options.map(option => ({
        ...option,
        leading: <CryptoAssetIcon id={option.value} ticker={option.description ?? option.label} />,
      })),
    },
  };
}
