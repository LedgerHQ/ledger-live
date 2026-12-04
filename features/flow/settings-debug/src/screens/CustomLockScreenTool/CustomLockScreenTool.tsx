import React from "react";
import { CustomLockScreenToolView } from "./CustomLockScreenToolView";
import type { CustomLockScreenToolProps } from "./CustomLockScreenTool.types";
import { useCustomLockScreenToolViewModel } from "./useCustomLockScreenToolViewModel";

export function CustomLockScreenTool(props: CustomLockScreenToolProps) {
  return <CustomLockScreenToolView {...useCustomLockScreenToolViewModel(props)} />;
}
