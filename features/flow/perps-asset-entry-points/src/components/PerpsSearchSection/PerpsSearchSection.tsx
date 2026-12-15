import React from "react";
import type { PerpsSearchSectionProps } from "./PerpsSearchSection.types";
import { PerpsSearchSectionView } from "./PerpsSearchSectionView";
import { usePerpsSearchSectionViewModel } from "./usePerpsSearchSectionViewModel";

export function PerpsSearchSection(props: PerpsSearchSectionProps) {
  const viewModel = usePerpsSearchSectionViewModel(props);
  if (!viewModel) return null;
  return <PerpsSearchSectionView {...viewModel} />;
}
