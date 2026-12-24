import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-rnative";
import { Circle, G, Path } from "react-native-svg";
import {
  STEP_BADGE_RADIUS,
  STEP_DIGIT_PATHS,
  stepOpacity,
  type RebootIllustrationProps,
  type RebootStep,
} from "./rebootStep";

type RebootStepBadgeProps = RebootIllustrationProps &
  Readonly<{ step: RebootStep; cx: number; cy: number }>;

export function RebootStepBadge({ step, cx, cy, activeStep }: RebootStepBadgeProps) {
  const { theme } = useTheme();
  const isReconnectStep = step === 2;
  return (
    <G opacity={stepOpacity(step, activeStep)} transform={`translate(${cx} ${cy})`}>
      <Circle
        r={STEP_BADGE_RADIUS}
        fill={isReconnectStep ? theme.colors.bg.accent : theme.colors.text.base}
      />
      <Path
        d={STEP_DIGIT_PATHS[step]}
        stroke={isReconnectStep ? theme.colors.text.onAccent : theme.colors.bg.canvasSheet}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </G>
  );
}
