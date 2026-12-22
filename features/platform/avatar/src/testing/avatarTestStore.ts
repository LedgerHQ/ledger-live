import { configureStore, type ReducersMapObject } from "@reduxjs/toolkit";
import avatarReducer, { resolveAvatar, type StoredAvatar } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import featureFlagsReducer from "@shared/feature-flags";
import { getAvatarUrl, getDefaultAvatarUrl } from "../urls";

const CHOSEN_AVATAR = mockAvatar({ icon: "beer", color: "yellow" });

export const CHOSEN_AVATAR_TEST_URL = getAvatarUrl(resolveAvatar(CHOSEN_AVATAR));
export const DEFAULT_AVATAR_TEST_URL = getDefaultAvatarUrl();

type AvatarTestStoreOptions = Readonly<{
  /** State of the `avatar` feature flag. */
  isEnabled: boolean;
  /** Defaults to the beer on yellow avatar, whose url is `CHOSEN_AVATAR_TEST_URL`. */
  avatar?: StoredAvatar;
  /** The reducers of the host test, next to the `featureFlags` and `avatar` ones. */
  reducers?: ReducersMapObject;
  /** The preloaded state of those reducers. */
  preloadedState?: Record<string, unknown>;
}>;

/** A store holding what `useMyAvatarUrl` reads, and the reducers and state of the host test. */
export function createAvatarTestStore({
  isEnabled,
  avatar = CHOSEN_AVATAR,
  reducers = {},
  preloadedState = {},
}: AvatarTestStoreOptions) {
  const featureFlags = featureFlagsReducer(undefined, { type: "@@INIT" });

  return configureStore({
    reducer: { ...reducers, featureFlags: featureFlagsReducer, avatar: avatarReducer },
    preloadedState: {
      ...preloadedState,
      featureFlags: {
        ...featureFlags,
        resolved: { ...featureFlags.resolved, avatar: { enabled: isEnabled } },
      },
      avatar,
    },
  });
}
