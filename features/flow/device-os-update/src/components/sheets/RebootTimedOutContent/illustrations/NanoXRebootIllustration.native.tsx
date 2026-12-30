import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-rnative";
import Svg, { Path } from "react-native-svg";
import { RebootStepBadge } from "./RebootStepBadge";
import { stepOpacity, type RebootIllustrationProps } from "./rebootStep";

export function NanoXRebootIllustration({ activeStep }: RebootIllustrationProps) {
  const { theme } = useTheme();
  const base = theme.colors.text.base;
  const sheet = theme.colors.bg.canvasSheet;
  const accent = theme.colors.bg.accent;
  return (
    <Svg
      width="100%"
      viewBox="-81 0 362 200"
      style={{ maxWidth: 362, aspectRatio: 362 / 200 }}
      fill="none"
      strokeWidth="0.6"
      testID="os-update-reboot-illustration"
    >
      <Path
        d="M159.35 28.46a15.81 15.81 0 1 0 31.62 0a15.81 15.81 0 1 0 -31.62 0"
        stroke={base}
        strokeWidth="0.76"
        transform="translate(23 72)"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M14 29a16 16 0 1 0 32 0a16 16 0 1 0 -32 0"
        stroke={accent}
        strokeWidth="0.76"
        fill={accent}
        fillOpacity="0.2"
        transform="translate(23 72)"
      />
      <Path
        d="M64.5 12.65H134.06A2.53 2.53 0 0 1 136.59 15.18V43A2.53 2.53 0 0 1 134.06 45.53H64.5A2.53 2.53 0 0 1 61.97 43V15.18A2.53 2.53 0 0 1 64.5 12.65Z"
        stroke={base}
        strokeWidth="0.76"
        fill={sheet}
        transform="translate(23 72)"
      />
      <Path
        d="M197.594 0.3H7.888C3.697 0.3 0.3 3.697 0.3 7.888V49.624C0.3 53.815 3.697 57.212 7.888 57.212H197.594"
        stroke={base}
        strokeWidth="0.76"
        transform="translate(22.7 71.7)"
      />
      <Path
        d="M175.16 0.38H336.41A7.21 7.21 0 0 1 343.62 7.59V49.32A7.21 7.21 0 0 1 336.41 56.53H175.16A28.07 28.07 0 0 1 147.09 28.46V28.45A28.07 28.07 0 0 1 175.16 0.38Z"
        stroke={base}
        strokeWidth="0.76"
        transform="translate(23 72)"
      />
      <RebootStepBadge step={2} cx={53} cy={101} activeStep={activeStep} />
      <Path
        d="M17.954 127.8V55.223H8.146V127.8M19.915 14.031L19.915 2.262C19.915 1.178 19.037 0.3 17.954 0.3L8.146 0.3C7.063 0.3 6.185 1.178 6.185 2.262V14.031H19.915ZM4.223 55.223H21.877C24.044 55.223 25.8 53.467 25.8 51.3V17.954C25.8 15.787 24.044 14.031 21.877 14.031H4.223C2.056 14.031 0.3 15.787 0.3 17.954L0.3 51.3C0.3 53.467 2.056 55.223 4.223 55.223Z"
        stroke={base}
        transform="rotate(90 -52.25 100.75) translate(-65.3 36.7)"
      />
      <Path
        opacity={stepOpacity(1, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={base}
        strokeWidth="2"
        transform="translate(1.5 63.5) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={accent}
        strokeWidth="2"
        transform="translate(1.5 136.5) rotate(180) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <RebootStepBadge step={1} cx={-26} cy={64} activeStep={activeStep} />
      <RebootStepBadge step={2} cx={-26} cy={137} activeStep={activeStep} />
    </Svg>
  );
}
