import React from "react";
import { BorrowAssetCtaView } from "./BorrowAssetCtaView";
import { useBorrowAssetCtaViewModel, type BorrowAssetCtaProps } from "./useBorrowAssetCtaViewModel";

export function BorrowAssetCta(props: BorrowAssetCtaProps) {
  return <BorrowAssetCtaView {...useBorrowAssetCtaViewModel(props)} />;
}
