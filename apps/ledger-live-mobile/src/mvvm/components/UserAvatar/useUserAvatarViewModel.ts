import { useMyAvatarUrl } from "@features/platform-avatar";
import type { UserAvatarProps, UserAvatarViewProps } from "./types";

const DEFAULT_LABEL = "My wallet avatar";

export function useUserAvatarViewModel({
  size = "lg",
  showNotification,
  showEditBadge,
  onPress,
  testID = "my-wallet-avatar",
  accessibilityLabel,
}: UserAvatarProps): UserAvatarViewProps {
  const url = useMyAvatarUrl();

  return {
    url,
    label: accessibilityLabel ?? DEFAULT_LABEL,
    size,
    showNotification,
    showEditBadge,
    onPress,
    testID,
  };
}
