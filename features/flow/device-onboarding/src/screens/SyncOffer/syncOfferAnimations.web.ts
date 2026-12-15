import darkLoadingAnimation from "../Checks/animations/dark/loading.lottie";
import darkSuccessAnimation from "../Checks/animations/dark/success.lottie";
import lightLoadingAnimation from "../Checks/animations/light/loading.lottie";
import lightSuccessAnimation from "../Checks/animations/light/success.lottie";
import darkCloudSyncAnimation from "./animations/dark/cloud-sync.lottie";
import lightCloudSyncAnimation from "./animations/light/cloud-sync.lottie";

/** The animation asset URLs of each sync offer phase, per color scheme. */
export const syncOfferAnimations = {
  light: {
    offer: lightCloudSyncAnimation,
    synchronizing: lightLoadingAnimation,
    success: lightSuccessAnimation,
  },
  dark: {
    offer: darkCloudSyncAnimation,
    synchronizing: darkLoadingAnimation,
    success: darkSuccessAnimation,
  },
} as const;
