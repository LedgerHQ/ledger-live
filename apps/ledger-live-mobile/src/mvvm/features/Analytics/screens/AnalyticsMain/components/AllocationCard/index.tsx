import React, { memo } from "react";
import { AllocationCardView } from "./AllocationCardView";
import { useAllocationCardViewModel } from "./useAllocationCardViewModel";
import type { AllocationCardProps } from "./types";

export const AllocationCard = memo(function AllocationCard({
  screenName,
  onPress,
}: AllocationCardProps) {
  const viewModel = useAllocationCardViewModel(screenName, onPress);

  return <AllocationCardView {...viewModel} />;
});
