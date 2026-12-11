import React, { memo } from "react";
import { DetailedAllocationView } from "./DetailedAllocationView";
import { useDetailedAllocationViewModel } from "./useDetailedAllocationViewModel";
import type { DetailedAllocationProps } from "./types";

export const DetailedAllocation = memo(function DetailedAllocation({
  isOpen,
  onClose,
}: DetailedAllocationProps) {
  const viewModel = useDetailedAllocationViewModel({ onClose });

  return <DetailedAllocationView {...viewModel} isOpen={isOpen} />;
});
