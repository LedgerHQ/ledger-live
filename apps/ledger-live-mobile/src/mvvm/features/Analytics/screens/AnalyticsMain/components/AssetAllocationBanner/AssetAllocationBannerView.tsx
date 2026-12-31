import React from "react";
import {
  Box,
  Subheader,
  SubheaderRow,
  SubheaderShowMore,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import { NavigatorName } from "~/const";
import { AllocationCard } from "../AllocationCard";
import { DetailedAllocation } from "../DetailedAllocation";
import type { AssetAllocationBannerViewModelResult } from "./types";

export function AssetAllocationBannerView({
  title,
  isAllocationOpen,
  openAllocation,
  closeAllocation,
}: AssetAllocationBannerViewModelResult) {
  return (
    <Box lx={CONTAINER}>
      <Subheader>
        <SubheaderRow onPress={openAllocation}>
          <SubheaderTitle>{title}</SubheaderTitle>
          <SubheaderShowMore />
        </SubheaderRow>
      </Subheader>
      <AllocationCard screenName={NavigatorName.Analytics} onPress={openAllocation} />
      <DetailedAllocation isOpen={isAllocationOpen} onClose={closeAllocation} />
    </Box>
  );
}

const CONTAINER: LumenViewStyle = {
  flex: 1,
  flexDirection: "column",
  gap: "s12",
  marginTop: "s8",
};
