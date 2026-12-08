import darkLoadingAnimation from "./animations/dark/loading.lottie";
import darkScanAnimation from "./animations/dark/security-check.lottie";
import darkSuccessAnimation from "./animations/dark/success.lottie";
import lightLoadingAnimation from "./animations/light/loading.lottie";
import lightScanAnimation from "./animations/light/security-check.lottie";
import lightSuccessAnimation from "./animations/light/success.lottie";

export const checksAnimationSources = {
  light: {
    loading: lightLoadingAnimation,
    scan: lightScanAnimation,
    success: lightSuccessAnimation,
  },
  dark: {
    loading: darkLoadingAnimation,
    scan: darkScanAnimation,
    success: darkSuccessAnimation,
  },
} as const;
