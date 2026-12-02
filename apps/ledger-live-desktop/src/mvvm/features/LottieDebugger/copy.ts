export const COPY = {
  back: "Back",
  title: "Test Lottie animations",
  warning: "Debug tool: it only previews the device animations, nothing is sent to a device.",
  deviceModel: "Device model",
  animation: "Animation",
  light: "Light",
  dark: "Dark",
  summary: (animationKey: string, productName: string) =>
    `Showing '${animationKey}' for ${productName}`,
  sameAnimationAs: (animationKey: string) => `Same animation as ${animationKey}`,
} as const;
