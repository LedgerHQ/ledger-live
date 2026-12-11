import React from "react";
import { Pressable, Text, View } from "react-native";
import type {
  DonutChartCenterProps,
  DonutChartDescriptionProps,
  DonutChartProps,
  DonutChartTitleProps,
} from "@ledgerhq/lumen-ui-rnative/visualization";

// Reanimated worklets need a Babel plugin that Jest skips for node_modules
export function createLumenVisualizationMock() {
  const actual = jest.requireActual<typeof import("@ledgerhq/lumen-ui-rnative/visualization")>(
    "@ledgerhq/lumen-ui-rnative/visualization",
  );

  return {
    ...actual,
    DonutChart: ({
      series,
      activeId = null,
      onActiveIdChange,
      renderCenter,
      renderCenterActive,
    }: DonutChartProps) => {
      const total = series.reduce((sum, { value }) => sum + value, 0);
      const activeIndex = series.findIndex(({ id }) => id === activeId);
      const activeSegment =
        activeIndex === -1
          ? null
          : {
              ...series[activeIndex],
              percent: (series[activeIndex].value / total) * 100,
              percentLabel: `${Math.round((series[activeIndex].value / total) * 100)}%`,
            };

      return (
        <View testID="donut-chart">
          {series.map(({ id }) => (
            <Pressable
              key={id}
              testID={`detailed-allocation-segment-${id}`}
              onPress={() => onActiveIdChange?.(activeId === id ? null : id)}
            />
          ))}
          {activeSegment && renderCenterActive
            ? renderCenterActive({ activeSegment })
            : renderCenter?.({ activeSegment: null, series })}
        </View>
      );
    },
    DonutChartCenter: ({ children }: DonutChartCenterProps) => <View>{children}</View>,
    DonutChartTitle: ({ children, testID }: DonutChartTitleProps) => (
      <Text testID={testID}>{children}</Text>
    ),
    DonutChartDescription: ({ children, testID }: DonutChartDescriptionProps) => (
      <Text testID={testID}>{children}</Text>
    ),
  };
}
