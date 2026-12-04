import React from "react";
import { LottieDebuggerView } from "./LottieDebuggerView";
import type { LottieDebuggerProps } from "./LottieDebugger.types";
import { useLottieDebuggerViewModel } from "./useLottieDebuggerViewModel";

/** Previews the device animations the app gives, per model, key and theme. Desktop only. */
export function LottieDebugger<ModelId extends string, Animation>(
  props: LottieDebuggerProps<ModelId, Animation>,
) {
  return <LottieDebuggerView {...useLottieDebuggerViewModel(props)} />;
}
