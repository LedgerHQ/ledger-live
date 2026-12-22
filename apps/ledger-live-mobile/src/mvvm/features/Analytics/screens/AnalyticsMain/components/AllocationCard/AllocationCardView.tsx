import React, { useCallback } from "react";
import type { PressableStateCallbackType } from "react-native";
import { Box, Pressable } from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import {
  DonutChart,
  DonutChartCenter,
  DonutChartTitle,
  Legend,
} from "@ledgerhq/lumen-ui-rnative/visualization";
import type { AllocationCardViewModelResult } from "./types";

export function AllocationCardView({
  segments,
  assetsCount,
  onPress,
}: AllocationCardViewModelResult) {
  const renderCenter = useCallback(
    () => (
      <DonutChartCenter>
        <DonutChartTitle>{assetsCount}</DonutChartTitle>
      </DonutChartCenter>
    ),
    [assetsCount],
  );

  return (
    <Pressable lx={CARD} style={getCardStyle} onPress={onPress} testID="analytics-allocations">
      <Box pointerEvents="none">
        <DonutChart series={segments} size="sm" renderCenter={renderCenter} />
      </Box>
      <Legend series={segments} lx={LEGEND} />
    </Pressable>
  );
}

const PRESSED_OPACITY = 0.7;

const getCardStyle = ({ pressed }: PressableStateCallbackType) => ({
  opacity: pressed ? PRESSED_OPACITY : 1,
});

const CARD: LumenViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: "s32",
  padding: "s24",
  borderRadius: "lg",
  backgroundColor: "surface",
};

const LEGEND: LumenViewStyle = { flex: 1, maxHeight: "s64", overflow: "hidden" };
