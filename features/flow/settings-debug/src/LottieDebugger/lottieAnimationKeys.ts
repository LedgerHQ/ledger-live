export const LOTTIE_ANIMATION_KEYS = [
  "plugAndPinCode",
  "enterPinCode",
  "quitApp",
  "allowManager",
  "openApp",
  "verify",
  "sign",
  "installLoading",
  "firmwareUpdating",
] as const;

export type LottieAnimationKey = (typeof LOTTIE_ANIMATION_KEYS)[number];
