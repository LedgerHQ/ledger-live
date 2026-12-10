import React from "react";
import { ScrollView } from "react-native";
import { Box, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import { LineChart as LumenLineChart } from "@ledgerhq/lumen-ui-rnative/visualization";
import { LineChartPoints } from "./LineChartPoints";
import { LineChartScrubber } from "./LineChartScrubber";
import type { LineChartViewModelResult } from "./useLineChartViewModel";

type Props<TRange extends string> = Readonly<LineChartViewModelResult<TRange>>;

export function LineChartView<TRange extends string>({
  chartSeries,
  selectedRange,
  handleSelectedChange,
  ranges,
  accessibilityLabel,
  height,
  isLoading,
  emptyLabel,
  testID,
  points,
  pointTooltips,
  enableScrubber,
  showScrubberTooltip,
  showScrubberBeacons,
  pointTooltipsOnly,
  formatValue,
  tooltipTitle,
  onScrubberPositionChange,
  showArea,
  showXAxis,
  showYAxis,
  xAxis,
  yAxis,
  rangeSelectorTrailing,
  plotContent,
}: Props<TRange>) {
  const segmentedControl = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      alwaysBounceHorizontal={false}
      contentContainerStyle={rangeSelectorScrollContentStyle}
    >
      <SegmentedControl
        selectedValue={selectedRange}
        onSelectedChange={handleSelectedChange}
        accessibilityLabel={accessibilityLabel}
        tabLayout="fit"
        lx={rangeSelectorStyle}
      >
        {ranges.map(({ value, label }) => (
          <SegmentedControlButton key={value} value={value} lx={rangeButtonStyle}>
            {label}
          </SegmentedControlButton>
        ))}
      </SegmentedControl>
    </ScrollView>
  );

  return (
    <Box lx={containerStyle} testID={testID}>
      {plotContent ? (
        <Box lx={plotContentStyle} style={{ minHeight: height }}>
          {plotContent}
        </Box>
      ) : (
        <LumenLineChart
          series={chartSeries}
          loading={isLoading}
          emptyLabel={emptyLabel}
          height={height}
          showArea={showArea}
          enableScrubbing={enableScrubber}
          onScrubberPositionChange={onScrubberPositionChange}
          showXAxis={showXAxis}
          showYAxis={showYAxis}
          xAxis={xAxis}
          yAxis={yAxis}
        >
          <LineChartPoints points={points} formatValue={formatValue} />
          {enableScrubber && (
            <LineChartScrubber
              series={chartSeries}
              formatValue={formatValue}
              tooltipTitle={tooltipTitle}
              showTooltip={showScrubberTooltip}
              showBeacons={showScrubberBeacons}
              pointTooltips={pointTooltips}
              pointTooltipsOnly={pointTooltipsOnly}
            />
          )}
        </LumenLineChart>
      )}

      {rangeSelectorTrailing ? (
        <Box lx={rangeSelectorRowStyle}>
          <Box lx={rangeSelectorControlStyle}>{segmentedControl}</Box>
          {rangeSelectorTrailing}
        </Box>
      ) : (
        segmentedControl
      )}
    </Box>
  );
}

const containerStyle: LumenViewStyle = {
  gap: "s24",
};

const plotContentStyle: LumenViewStyle = {
  justifyContent: "center",
};

const rangeSelectorRowStyle: LumenViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: "s8",
};

const rangeSelectorControlStyle: LumenViewStyle = {
  flex: 1,
  minWidth: "s0",
};

const rangeSelectorScrollContentStyle = { flexGrow: 1 } as const;

// "fit" places the pill from each button's measured layout; "fixed" can miss the initial index.
const rangeSelectorStyle: LumenViewStyle = {
  flexGrow: 1,
};

const rangeButtonStyle: LumenViewStyle = {
  flexGrow: 1,
  minWidth: "s36",
  paddingHorizontal: "s8",
};
