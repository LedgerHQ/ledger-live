import React from "react";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import type { CryptoAssetIconProps } from "./CryptoAssetIcon.types";

export function CryptoAssetIcon({ id, ticker }: CryptoAssetIconProps) {
  return <CryptoIcon ledgerId={id} ticker={ticker} size={24} />;
}
