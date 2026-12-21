import type { AvatarPickerOption } from "../../AvatarPickerView.types";

export type AvatarOptionProps = AvatarPickerOption<string> &
  Readonly<{
    isSelected: boolean;
    size: "sm" | "md";
    testID: string;
  }>;
