import { DeviceModelId } from "@ledgerhq/types-devices";
import type { AnimationKey } from "~/renderer/components/DeviceAction/animations";

export const LOTTIE_DEVICE_MODEL_IDS = [
  DeviceModelId.apex,
  DeviceModelId.europa,
  DeviceModelId.stax,
  DeviceModelId.nanoSP,
  DeviceModelId.nanoX,
  DeviceModelId.nanoS,
] as const;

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
] as const satisfies readonly AnimationKey[];

export const DEFAULT_LOTTIE_DEVICE_MODEL_ID = DeviceModelId.stax;
export const DEFAULT_LOTTIE_ANIMATION_KEY: LottieAnimationKey = "enterPinCode";

export type LottieDeviceModelId = (typeof LOTTIE_DEVICE_MODEL_IDS)[number];
export type LottieAnimationKey = (typeof LOTTIE_ANIMATION_KEYS)[number];
