import type { ReactNode } from "react";

export type LottieToolTheme = "light" | "dark";

export type LottieToolDeviceModel = Readonly<{ id: string; name: string }>;

export type LottieToolAnimation = Readonly<{
  modelId: string;
  animationKey: string;
  theme: LottieToolTheme;
}>;

export type LottieToolProps = Readonly<{
  /** In the order of the device model select. */
  deviceModels: readonly LottieToolDeviceModel[];
  initialDeviceModelId: string;
  /** The animations of a device model, in the order of the animation select. */
  getAnimationKeys: (modelId: string) => readonly string[];
  /** Plays an animation, filling its width. The app owns the player and the animation files. */
  renderAnimation: (animation: LottieToolAnimation) => ReactNode;
}>;
