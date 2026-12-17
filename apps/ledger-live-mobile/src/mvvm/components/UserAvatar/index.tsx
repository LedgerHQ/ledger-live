import React from "react";
import { UserAvatarView } from "./UserAvatarView";
import { useUserAvatarViewModel } from "./useUserAvatarViewModel";
import type { UserAvatarProps } from "./types";

export function UserAvatar(props: Readonly<UserAvatarProps>) {
  return <UserAvatarView {...useUserAvatarViewModel(props)} />;
}
