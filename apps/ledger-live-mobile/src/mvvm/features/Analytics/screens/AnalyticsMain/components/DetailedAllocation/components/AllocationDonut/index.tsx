import React, { memo, useCallback } from "react";
import type { PressableStateCallbackType } from "react-native";
import { Box, Pressable } from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import { ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import {
  DonutChart,
  DonutChartCenter,
  DonutChartDescription,
  DonutChartTitle,
} from "@ledgerhq/lumen-ui-rnative/visualization";
import type { DonutActiveSegment, DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";
import type { AllocationCenter } from "../../types";

type AllocationDonutProps = Readonly<{
  segments: DonutSegment[];
  assetsCount: number;
  activeId: string | null;
  centers: ReadonlyMap<string, AllocationCenter>;
  accessibilityLabel: string;
  onActiveIdChange: (id: string | null) => void;
}>;

export const AllocationDonut = memo(function AllocationDonut({
  segments,
  assetsCount,
  activeId,
  centers,
  accessibilityLabel,
  onActiveIdChange,
}: AllocationDonutProps) {
  const renderCenter = useCallback(
    () => (
      <DonutChartCenter>
        <DonutChartTitle testID="detailed-allocation-assets-count">{assetsCount}</DonutChartTitle>
      </DonutChartCenter>
    ),
    [assetsCount],
  );

  const renderCenterActive = useCallback(
    ({ activeSegment }: { activeSegment: DonutActiveSegment }) => {
      const center = centers.get(activeSegment.id);
      const label = center?.label ?? activeSegment.label;
      const percentLabel = center?.percentLabel ?? activeSegment.percentLabel;
      const onPress = center?.onPress;

      const content = (
        <>
          <DonutChartTitle size="sm" testID="detailed-allocation-active-percent">
            {percentLabel}
          </DonutChartTitle>
          <Box lx={LABEL_ROW}>
            <DonutChartDescription testID="detailed-allocation-active-name">
              {label}
            </DonutChartDescription>
            {onPress ? <ChevronRight size={12} lx={{ color: "muted" }} /> : null}
          </Box>
        </>
      );

      return (
        <DonutChartCenter>
          {onPress ? (
            <Pressable
              lx={PRESSABLE_CENTER}
              style={getCenterStyle}
              onPress={onPress}
              hitSlop={PRESSABLE_HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${percentLabel}`}
              testID="detailed-allocation-active-center"
            >
              {content}
            </Pressable>
          ) : (
            content
          )}
        </DonutChartCenter>
      );
    },
    [centers],
  );

  return (
    <Box lx={CHART_CONTAINER}>
      <DonutChart
        series={segments}
        size="md"
        enableColorContrast
        accessibilityLabel={accessibilityLabel}
        activeId={activeId}
        onActiveIdChange={onActiveIdChange}
        renderCenter={renderCenter}
        renderCenterActive={renderCenterActive}
      />
    </Box>
  );
});

const PRESSED_OPACITY = 0.7;
const PRESSABLE_HIT_SLOP = 8;

const getCenterStyle = ({ pressed }: PressableStateCallbackType) => ({
  opacity: pressed ? PRESSED_OPACITY : 1,
});

const CHART_CONTAINER: LumenViewStyle = {
  alignItems: "center",
  paddingTop: "s24",
  paddingBottom: "s32",
};

const PRESSABLE_CENTER: LumenViewStyle = { alignItems: "center" };

const LABEL_ROW: LumenViewStyle = { flexDirection: "row", alignItems: "center", gap: "s2" };
