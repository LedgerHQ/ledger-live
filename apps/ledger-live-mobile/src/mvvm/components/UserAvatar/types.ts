import type { AvatarProps } from "@ledgerhq/lumen-ui-rnative";

export type UserAvatarProps = Readonly<{
  size?: AvatarProps["size"];
  showNotification?: boolean;
  showEditBadge?: boolean;
  /** When provided, the avatar is pressable. */
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}>;

export type UserAvatarViewProps = Readonly<{
  url: string;
  label: string;
  size: NonNullable<AvatarProps["size"]>;
  showNotification?: boolean;
  showEditBadge?: boolean;
  onPress?: () => void;
  testID: string;
}>;
