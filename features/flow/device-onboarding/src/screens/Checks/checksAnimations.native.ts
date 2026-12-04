import { resolveLottieSource } from "../../components/Lottie/Lottie";
import darkLoadingAnimation from "./animations/dark/loading.lottie";
import darkScanAnimation from "./animations/dark/security-check.lottie";
import darkSuccessAnimation from "./animations/dark/success.lottie";
import lightLoadingAnimation from "./animations/light/loading.lottie";
import lightScanAnimation from "./animations/light/security-check.lottie";
import lightSuccessAnimation from "./animations/light/success.lottie";

/** The checks animations, resolved for the bundler. The sync offer screen shows two of them too. */
export const checksAnimationSources = {
  light: {
    loading: resolveLottieSource(lightLoadingAnimation),
    scan: resolveLottieSource(lightScanAnimation),
    success: resolveLottieSource(lightSuccessAnimation),
  },
  dark: {
    loading: resolveLottieSource(darkLoadingAnimation),
    scan: resolveLottieSource(darkScanAnimation),
    success: resolveLottieSource(darkSuccessAnimation),
  },
} as const;
