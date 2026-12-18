import type { AvatarColorId, AvatarIconId } from "@domain/entity-avatar";

export type AvatarPickerIconOption = Readonly<{
  id: AvatarIconId;
  label: string;
  url: string;
  isSelected: boolean;
}>;

export type AvatarPickerColorOption = Readonly<{
  id: AvatarColorId;
  label: string;
  url: string;
  isSelected: boolean;
}>;

export type AvatarPickerStatus = "loading" | "error" | "ready";

export type AvatarPickerViewProps = Readonly<{
  isOpen: boolean;
  status: AvatarPickerStatus;
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
  title: string;
  caption: string;
  applyLabel: string;
  previewUrl: string;
  previewAlt: string;
  iconsGroupLabel: string;
  colorsGroupLabel: string;
  iconRows: readonly (readonly AvatarPickerIconOption[])[];
  colors: readonly AvatarPickerColorOption[];
  onClose: () => void;
  onSelectIcon: (icon: AvatarIconId) => void;
  onSelectColor: (color: AvatarColorId) => void;
  onApply: () => void;
  onRetry: () => void;
}>;
