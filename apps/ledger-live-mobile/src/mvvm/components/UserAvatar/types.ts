import type { AvatarProps } from "@ledgerhq/lumen-ui-rnative";

export type UserAvatarProps = Readonly<{
  size?: AvatarProps["size"];
  showNotification?: boolean;
  showEditBadge?: boolean;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}>;

export type UserAvatarViewProps = UserAvatarProps &
  Readonly<{
    avatarUrl: string;
  }>;
