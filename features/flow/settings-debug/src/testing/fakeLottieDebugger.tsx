import React from "react";
import type { LottieDebuggerProps } from "../LottieDebugger/LottieDebugger.types";
import type { LottieAnimationKey } from "../LottieDebugger/lottieAnimationKeys";

const SHARED_ANIMATIONS: Partial<Record<LottieAnimationKey, LottieAnimationKey>> = {
  enterPinCode: "plugAndPinCode",
  sign: "quitApp",
};

function FakeAnimationPlayer({ animation }: Readonly<{ animation: string | null }>) {
  return <span>{animation ?? "no animation"}</span>;
}

export const fakeLottieDebuggerProps: LottieDebuggerProps<"stax" | "nanoX" | "flex", string> = {
  deviceModels: [
    { id: "nanoX", name: "Nano X" },
    { id: "stax", name: "Stax" },
    { id: "flex", name: "Flex" },
  ],
  initialDeviceModelId: "stax",
  getAnimation: (modelId, theme, key) =>
    modelId === "flex" ? null : `${modelId}/${theme}/${SHARED_ANIMATIONS[key] ?? key}`,
  AnimationPlayer: FakeAnimationPlayer,
};
