import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-rnative";
import Svg, { Path } from "react-native-svg";
import { RebootStepBadge } from "./RebootStepBadge";
import { stepOpacity, type RebootIllustrationProps } from "./rebootStep";

export function StaxRebootIllustration({ activeStep }: RebootIllustrationProps) {
  const { theme } = useTheme();
  const base = theme.colors.text.base;
  const accent = theme.colors.bg.accent;
  return (
    <Svg
      width="100%"
      viewBox="-81 0 362 260"
      style={{ maxWidth: 362, aspectRatio: 362 / 260 }}
      fill="none"
      strokeWidth="0.6"
      testID="os-update-reboot-illustration"
    >
      <Path
        d="M49.2 13.6H143.75A10 10 0 0 1 153.75 23.6V172.7A10 10 0 0 1 143.75 182.7H49.2Z"
        stroke={base}
      />
      <Path
        d="M49.2 18.2H142.5A8 8 0 0 1 150.5 26.2V170.5A8 8 0 0 1 142.5 178.5H49.2"
        stroke={base}
      />
      <Path
        d="M52 16H143A9 9 0 0 1 152 25V171.6A9 9 0 0 1 143 180.6H52"
        stroke={base}
        strokeWidth="0.4"
        strokeDasharray="1.5 1.5"
      />
      <Path
        d="M154.65 35H154.75A0.9 0.9 0 0 1 155.65 35.9V60.1A0.9 0.9 0 0 1 154.75 61H154.65A0.9 0.9 0 0 1 153.75 60.1V35.9A0.9 0.9 0 0 1 154.65 35Z"
        stroke={base}
      />
      <Path
        d="M0.5 4.75V0.5H7.5M11 0.5H18V4.75M0.5 11V15.25H7.5M11 15.25H18V11M7.5 4.5V11H12"
        stroke={base}
        strokeWidth="1"
        transform="translate(91.67 87.5) scale(0.957)"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={accent}
        strokeWidth="2"
        transform="translate(175.5 48) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M162 40H162A1 1 0 0 1 163 41V55A1 1 0 0 1 162 56H162A1 1 0 0 1 161 55V41A1 1 0 0 1 162 40Z"
        fill={accent}
      />
      <RebootStepBadge step={2} cx={201} cy={48} activeStep={activeStep} />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={accent}
        strokeWidth="2"
        transform="translate(128.5 201.5) rotate(90) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        opacity={stepOpacity(1, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={base}
        strokeWidth="2"
        transform="translate(71.5 201.5) rotate(-90) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <RebootStepBadge step={2} cx={129} cy={229} activeStep={activeStep} />
      <RebootStepBadge step={1} cx={72} cy={229} activeStep={activeStep} />
      <Path
        d="M98.25 192.25H102.75A1 1 0 0 1 103.75 193.25V198.75A0 0 0 0 1 103.75 198.75H97.25A0 0 0 0 1 97.25 198.75V193.25A1 1 0 0 1 98.25 192.25Z"
        stroke={base}
      />
      <Path
        d="M96 199.25H105A1.75 1.75 0 0 1 106.75 201V218A1.75 1.75 0 0 1 105 219.75H96A1.75 1.75 0 0 1 94.25 218V201A1.75 1.75 0 0 1 96 199.25Z"
        stroke={base}
      />
      <Path d="M5.25 37.25V0.25H0.25V37.25" stroke={base} transform="translate(97.75 219.75)" />
    </Svg>
  );
}
