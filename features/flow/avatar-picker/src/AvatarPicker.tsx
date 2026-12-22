import React from "react";
import { AvatarPickerView } from "./AvatarPickerView";
import { useAvatarPickerViewModel } from "./useAvatarPickerViewModel";
import type { AvatarPickerProps } from "./AvatarPicker.types";

export function AvatarPicker(props: AvatarPickerProps) {
  return <AvatarPickerView {...useAvatarPickerViewModel(props)} />;
}
