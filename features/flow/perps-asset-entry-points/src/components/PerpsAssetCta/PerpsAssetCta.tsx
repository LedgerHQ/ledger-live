import React from "react";
import type { PerpsAssetCtaProps } from "./PerpsAssetCta.types";
import { PerpsAssetCtaView } from "./PerpsAssetCtaView";
import { usePerpsAssetCtaViewModel } from "./usePerpsAssetCtaViewModel";

export function PerpsAssetCta(props: PerpsAssetCtaProps) {
  const viewModel = usePerpsAssetCtaViewModel(props);
  if (!viewModel) return null;
  return <PerpsAssetCtaView {...viewModel} />;
}
