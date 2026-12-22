import type { AvatarPickerViewProps } from "../../AvatarPickerView.types";

export type PickerContentProps = Omit<
  AvatarPickerViewProps,
  "isOpen" | "applyLabel" | "onClose" | "onApply"
>;
