import type { ComponentType } from "react";
import type { LottieAnimationKey } from "./lottieAnimationKeys";

export type LottieTheme = "light" | "dark";

export type LottieDeviceModel<ModelId extends string> = Readonly<{ id: ModelId; name: string }>;

export type LottieAnimationPlayerProps<Animation> = Readonly<{ animation: Animation | null }>;

export type LottieDebuggerProps<ModelId extends string, Animation> = Readonly<{
  /** In the order of the device model select. */
  deviceModels: readonly LottieDeviceModel<ModelId>[];
  initialDeviceModelId: ModelId;
  getAnimation: (modelId: ModelId, theme: LottieTheme, key: LottieAnimationKey) => Animation | null;
  AnimationPlayer: ComponentType<LottieAnimationPlayerProps<Animation>>;
  testID?: string;
}>;

export type LottieSelectViewProps = Readonly<{
  label: string;
  items: Readonly<{ value: string; label: string; description?: string }>[];
  value: string;
  onSelect: (value: string | null) => void;
  testID: string;
}>;

export type LottiePreviewViewProps<Animation> = Readonly<{
  theme: LottieTheme;
  title: string;
  animation: Animation | null;
  testID: string;
}>;

export type LottieDebuggerViewProps<Animation> = Readonly<{
  warning: string;
  modelSelect: LottieSelectViewProps;
  animationSelect: LottieSelectViewProps;
  summary: string;
  previews: readonly LottiePreviewViewProps<Animation>[];
  AnimationPlayer: ComponentType<LottieAnimationPlayerProps<Animation>>;
  testID: string;
}>;
