import React from "react";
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
  const isReconnectStep = step === 2;
  return (
    <g opacity={stepOpacity(step, activeStep)} transform={`translate(${cx} ${cy})`}>
      <circle
        r={STEP_BADGE_RADIUS}
        fill={isReconnectStep ? "var(--background-accent)" : "var(--text-base)"}
      />
      <path
        d={STEP_DIGIT_PATHS[step]}
        stroke={isReconnectStep ? "var(--text-on-accent)" : "var(--background-canvas-sheet)"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}
