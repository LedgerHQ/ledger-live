import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-rnative";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { RebootStepBadge } from "./RebootStepBadge";
import { stepOpacity, type RebootIllustrationProps } from "./rebootStep";

export function NanoSRebootIllustration({ activeStep }: RebootIllustrationProps) {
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
      <Defs>
        <LinearGradient
          id="fade"
          x1="177.301"
          y1="28.7559"
          x2="245.301"
          y2="28.7559"
          gradientUnits="userSpaceOnUse"
        >
          <Stop stopColor={base} />
          <Stop offset="1" stopColor={base} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path
        d="M159.653 28.756a15.809 15.809 0 1 0 31.618 0a15.809 15.809 0 1 0 -31.618 0"
        stroke={base}
        transform="translate(22.7 71.7)"
      />
      <Path
        d="M40.8 12.947H110.359A2.529 2.529 0 0 1 112.888 15.476V43.3A2.529 2.529 0 0 1 110.359 45.829H40.8A2.529 2.529 0 0 1 38.271 43.3V15.476A2.529 2.529 0 0 1 40.8 12.947Z"
        stroke={base}
        fill={sheet}
        transform="translate(22.7 71.7)"
      />
      <Path
        d="M197.594 0.3H7.888C3.697 0.3 0.3 3.697 0.3 7.888V49.624C0.3 53.815 3.697 57.212 7.888 57.212H197.594"
        stroke={base}
        transform="translate(22.7 71.7)"
      />
      <Path
        d="M175.462 57.212H336.712C340.903 57.212 344.3 53.814 344.3 49.624V7.888C344.3 3.697 340.903 0.3 336.712 0.3H175.462C159.746 0.3 147.006 13.04 147.006 28.756C147.006 44.472 159.746 57.212 175.462 57.212Z"
        stroke="url(#fade)"
        transform="translate(22.7 71.7)"
      />
      <Path
        d="M51.3 68.3H70.7A2 2 0 0 1 72.7 70.3V72A0 0 0 0 1 72.7 72H49.3A0 0 0 0 1 49.3 72V70.3A2 2 0 0 1 51.3 68.3Z"
        stroke={base}
      />
      <Path
        d="M126.3 68.3H145.7A2 2 0 0 1 147.7 70.3V72A0 0 0 0 1 147.7 72H124.3A0 0 0 0 1 124.3 72V70.3A2 2 0 0 1 126.3 68.3Z"
        stroke={base}
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke={accent}
        strokeWidth="2"
        transform="translate(61 47.5) rotate(-90) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        opacity={stepOpacity(2, activeStep)}
        d="M54 60H68A1 1 0 0 1 69 61V61A1 1 0 0 1 68 62H54A1 1 0 0 1 53 61V61A1 1 0 0 1 54 60Z"
        fill={accent}
      />
      <RebootStepBadge step={2} cx={61} cy={20} activeStep={activeStep} />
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
