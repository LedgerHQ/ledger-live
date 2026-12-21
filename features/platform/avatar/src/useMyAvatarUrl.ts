import { useMemo } from "react";
import { useSelector } from "react-redux";
import { selectResolvedAvatar } from "@domain/entity-avatar";
import { useFeature } from "@features/platform-feature-flags";
import { getAvatarUrl, getDefaultAvatarUrl } from "./urls";

export function useMyAvatarUrl(): string {
  const isAvatarEnabled = useFeature("avatar")?.enabled === true;
  const chosenAvatar = useSelector(selectResolvedAvatar);

  return useMemo(
    () => (isAvatarEnabled ? getAvatarUrl(chosenAvatar) : getDefaultAvatarUrl()),
    [isAvatarEnabled, chosenAvatar],
  );
}
