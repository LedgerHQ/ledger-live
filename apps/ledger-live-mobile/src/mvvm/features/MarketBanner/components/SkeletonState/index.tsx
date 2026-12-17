import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import SkeletonTile from "../SkeletonTile";

const SKELETON_COUNT = 8;

export const SkeletonState = () => {
  return (
    <Box lx={{ flexDirection: "row" }} testID="market-banner-skeleton">
      {Array.from({ length: SKELETON_COUNT }, (_, i) => (
        <SkeletonTile index={i} key={i} />
      ))}
    </Box>
  );
};
