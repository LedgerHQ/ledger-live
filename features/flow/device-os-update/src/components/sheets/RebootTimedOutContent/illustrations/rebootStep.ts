export type RebootStep = 1 | 2;

export type RebootIllustrationProps = Readonly<{ activeStep?: RebootStep }>;

const INACTIVE_STEP_OPACITY = 0.3;

export const stepOpacity = (step: RebootStep, activeStep: RebootStep | undefined): number =>
  activeStep === undefined || activeStep === step ? 1 : INACTIVE_STEP_OPACITY;

export const STEP_BADGE_RADIUS = 11;

/** Drawn rather than typeset, so each digit sits centred on the badge whatever the font. */
export const STEP_DIGIT_PATHS: Record<RebootStep, string> = {
  1: "M-1.6 -2.6L1 -4.5V4.5",
  2: "M-3 -2.1A3.1 3.1 0 1 1 2.5 0.4L-3.2 4.5H3.2",
};
