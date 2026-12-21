import { useMyAvatarUrl } from "@features/platform-avatar";
import type { UserAvatarProps, UserAvatarViewProps } from "./types";

export function useUserAvatarViewModel(props: UserAvatarProps): UserAvatarViewProps {
  const avatarUrl = useMyAvatarUrl();

  return { ...props, avatarUrl };
}
