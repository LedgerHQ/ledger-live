import React from "react";
import { RebootStepBadge } from "./RebootStepBadge";
import { stepOpacity, type RebootIllustrationProps } from "./rebootStep";

export function Gen5RebootIllustration({ activeStep }: RebootIllustrationProps) {
  return (
    <svg
      width="100%"
      viewBox="-81 16 362 244"
      style={{ maxWidth: 320 }}
      fill="none"
      strokeWidth="0.6"
      aria-hidden="true"
      data-testid="os-update-reboot-illustration"
    >
      <path
        d="M58.25 19.5H141.75A12 12 0 0 1 153.75 31.5V169A12 12 0 0 1 141.75 181H58.25A12 12 0 0 1 46.25 169V31.5A12 12 0 0 1 58.25 19.5Z"
        stroke="var(--text-base)"
      />
      <path
        d="M60 30H139.5A3 3 0 0 1 142.5 33V141.5A3 3 0 0 1 139.5 144.5H60A3 3 0 0 1 57 141.5V33A3 3 0 0 1 60 30Z"
        stroke="var(--text-base)"
      />
      <path
        d="M154.75 42.5H155.25A1 1 0 0 1 156.25 43.5V59A1 1 0 0 1 155.25 60H154.75A1 1 0 0 1 153.75 59V43.5A1 1 0 0 1 154.75 42.5Z"
        stroke="var(--text-base)"
      />
      <path
        d="M0.5 4.75V0.5H7.5M11 0.5H18V4.75M0.5 11V15.25H7.5M11 15.25H18V11M7.5 4.5V11H12"
        stroke="var(--text-base)"
        strokeWidth="1"
        transform="translate(88.5 77) scale(1.27)"
      />
      <path
        d="M0.5 4.75V0.5H7.5M11 0.5H18V4.75M0.5 11V15.25H7.5M11 15.25H18V11M7.5 4.5V11H12"
        stroke="var(--text-base)"
        strokeWidth="1"
        transform="translate(58 157) scale(0.89)"
      />
      <path
        d="M131 165H142.5A4 4 0 0 1 146.5 169V169A4 4 0 0 1 142.5 173H131A4 4 0 0 1 127 169V169A4 4 0 0 1 131 165Z"
        stroke="var(--text-base)"
      />
      <path
        d="M131 166.75H142.5A2.25 2.25 0 0 1 144.75 169V169A2.25 2.25 0 0 1 142.5 171.25H131A2.25 2.25 0 0 1 128.75 169V169A2.25 2.25 0 0 1 131 166.75Z"
        stroke="var(--text-base)"
      />
      <path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke="var(--background-accent)"
        strokeWidth="2"
        transform="translate(175.5 51) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        opacity={stepOpacity(2, activeStep)}
        d="M162 43H162A1 1 0 0 1 163 44V58A1 1 0 0 1 162 59H162A1 1 0 0 1 161 58V44A1 1 0 0 1 162 43Z"
        fill="var(--background-accent)"
      />
      <RebootStepBadge step={2} cx={201} cy={51} activeStep={activeStep} />
      <path
        opacity={stepOpacity(2, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke="var(--background-accent)"
        strokeWidth="2"
        transform="translate(128.5 201.5) rotate(90) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        opacity={stepOpacity(1, activeStep)}
        d="M0 3.5H17M3.5 7L0 3.5L3.5 0"
        stroke="var(--text-base)"
        strokeWidth="2"
        transform="translate(71.5 201.5) rotate(-90) translate(-8.5 -3.5)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <RebootStepBadge step={2} cx={129} cy={229} activeStep={activeStep} />
      <RebootStepBadge step={1} cx={72} cy={229} activeStep={activeStep} />
      <path
        d="M98.25 192.25H102.75A1 1 0 0 1 103.75 193.25V198.75A0 0 0 0 1 103.75 198.75H97.25A0 0 0 0 1 97.25 198.75V193.25A1 1 0 0 1 98.25 192.25Z"
        stroke="var(--text-base)"
      />
      <path
        d="M96 199.25H105A1.75 1.75 0 0 1 106.75 201V218A1.75 1.75 0 0 1 105 219.75H96A1.75 1.75 0 0 1 94.25 218V201A1.75 1.75 0 0 1 96 199.25Z"
        stroke="var(--text-base)"
      />
      <path
        d="M5.25 37.25V0.25H0.25V37.25"
        stroke="var(--text-base)"
        transform="translate(97.75 219.75)"
      />
    </svg>
  );
}
