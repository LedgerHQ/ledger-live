import React from "react";
import type { UserAvatarProps } from "./types";
import { UserAvatarView } from "./UserAvatarView";
import { useUserAvatarViewModel } from "./useUserAvatarViewModel";

export function UserAvatar(props: Readonly<UserAvatarProps>) {
  return <UserAvatarView {...useUserAvatarViewModel(props)} />;
}
