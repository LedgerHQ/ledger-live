import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-rnative";
import Svg, { Path } from "react-native-svg";
import { RebootStepBadge } from "./RebootStepBadge";
import { stepOpacity, type RebootIllustrationProps } from "./rebootStep";

export function FlexRebootIllustration({ activeStep }: RebootIllustrationProps) {
  const { theme } = useTheme();
  const base = theme.colors.text.base;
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
        d="M43.3 31.9A14 14 0 0 1 57.3 17.9H146A14 14 0 0 1 160 31.9V176.2A4 4 0 0 1 156 180.2H47.3A4 4 0 0 1 43.3 176.2Z"
        stroke={base}
      />
      <Path
        d="M45.8 180.2V32.7A12 12 0 0 1 57.8 20.7H145.5A12 12 0 0 1 157.5 32.7V180.2"
        stroke={base}
      />
      <Path
        d="M57.4 30.2H145.9A2 2 0 0 1 147.9 32.2V144.9A2 2 0 0 1 145.9 146.9H57.4A2 2 0 0 1 55.4 144.9V32.2A2 2 0 0 1 57.4 30.2Z"
        stroke={base}
      />
      <Path d="M45.8 162A8 8 0 0 1 53.8 154H149.5A8 8 0 0 1 157.5 162" stroke={base} />
      <Path
        d="M160.9 44.8H160.9A0.9 0.9 0 0 1 161.8 45.7V65.1A0.9 0.9 0 0 1 160.9 66H160.9A0.9 0.9 0 0 1 160 65.1V45.7A0.9 0.9 0 0 1 160.9 44.8Z"
        stroke={base}
      />
      <Path
        d="M0.5 4.75V0.5H7.5M11 0.5H18V4.75M0.5 11V15.25H7.5M11 15.25H18V11M7.5 4.5V11H12"
        stroke={base}
        strokeWidth="1"
        transform="translate(92.5 81.75) scale(1)"
      />
      <Path
        d="M0.5 4.75V0.5H7.5M11 0.5H18V4.75M0.5 11V15.25H7.5M11 15.25H18V11M7.5 4.5V11H12"
        stroke={base}
        strokeWidth="1"
        transform="translate(55.9 163.6) scale(0.57)"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={accent}
        strokeWidth="2"
        transform="translate(181.5 55) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M168 47H168A1 1 0 0 1 169 48V62A1 1 0 0 1 168 63H168A1 1 0 0 1 167 62V48A1 1 0 0 1 168 47Z"
        fill={accent}
      />
      <RebootStepBadge step={2} cx={207} cy={55} activeStep={activeStep} />
      <Path
        d="M9.25 65.25V28.25H4.25V65.25M10.25 7.25L10.25 1.25C10.25 0.698 9.802 0.25 9.25 0.25L4.25 0.25C3.698 0.25 3.25 0.698 3.25 1.25V7.25H10.25ZM2.25 28.25H11.25C12.355 28.25 13.25 27.355 13.25 26.25V9.25C13.25 8.145 12.355 7.25 11.25 7.25H2.25C1.145 7.25 0.25 8.145 0.25 9.25L0.25 26.25C0.25 27.355 1.145 28.25 2.25 28.25Z"
        stroke={base}
        strokeWidth="0.5"
        transform="rotate(90 0.5 54.5) translate(-6.25 21.75)"
      />
      <Path
        opacity={stepOpacity(1, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={base}
        strokeWidth="2"
        transform="translate(24.5 25.5) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={accent}
        strokeWidth="2"
        transform="translate(24.5 82.5) rotate(180) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <RebootStepBadge step={1} cx={-3} cy={26} activeStep={activeStep} />
      <RebootStepBadge step={2} cx={-3} cy={83} activeStep={activeStep} />
    </Svg>
  );
}
