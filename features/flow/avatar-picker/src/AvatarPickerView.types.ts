import type { AvatarColorId, AvatarIconId, ResolvedAvatar } from "@domain/entity-avatar";

export type AvatarPickerOption<Id extends string> = Readonly<{
  id: Id;
  url: string;
  onSelect: () => void;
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
  iconRows: readonly (readonly AvatarPickerOption<AvatarIconId>[])[];
  colors: readonly AvatarPickerOption<AvatarColorId>[];
  selected: ResolvedAvatar;
  onClose: () => void;
  onApply: () => void;
  onRetry: () => void;
}>;
