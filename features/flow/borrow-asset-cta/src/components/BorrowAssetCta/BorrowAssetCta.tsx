import React from "react";
import { Track } from "@shared/analytics-react";
import type { BorrowAssetCtaProps } from "./BorrowAssetCta.types";
import { BorrowAssetCtaView } from "./BorrowAssetCtaView";
import { useBorrowAssetCtaViewModel } from "./useBorrowAssetCtaViewModel";

export function BorrowAssetCta(props: BorrowAssetCtaProps) {
  const viewModel = useBorrowAssetCtaViewModel(props);
  if (!viewModel) return null;

  return (
    <>
      <Track key={viewModel.impressionKey} {...viewModel.impression} />
      <BorrowAssetCtaView {...viewModel.view} />
    </>
  );
}
