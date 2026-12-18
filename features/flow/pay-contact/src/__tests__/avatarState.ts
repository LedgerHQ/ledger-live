import avatarReducer, { type AvatarState } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import featureFlagsReducer from "@shared/feature-flags";

export const ME_AVATAR_URL = "https://cdn.test/me.png";
export const CHOSEN_AVATAR_URL =
  "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/yellow/beer.png";

export const avatarReducers = { featureFlags: featureFlagsReducer, avatar: avatarReducer };

export function makeAvatarPreloadedState({
  isEnabled = false,
  avatar = mockAvatar({ icon: "beer", color: "yellow" }),
}: Readonly<{ isEnabled?: boolean; avatar?: AvatarState }> = {}) {
  const featureFlags = featureFlagsReducer(undefined, { type: "@@INIT" });

  return {
    featureFlags: {
      ...featureFlags,
      resolved: { ...featureFlags.resolved, avatar: { enabled: isEnabled } },
    },
    avatar,
  };
}
