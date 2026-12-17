import { z } from "zod";
import {
  AVATAR_COLOR_IDS,
  AVATAR_ICON_IDS,
  DEFAULT_AVATAR_COLOR_ID,
  DEFAULT_AVATAR_ICON_ID,
} from "./constants";
import type { AvatarColorId, AvatarIconId, ResolvedAvatar, StoredAvatar } from "./types";

export const AvatarStateSchema = z.object({ icon: z.string(), color: z.string() });

export const AvatarDistantSchema = z.object({
  icon: z.string().optional(),
  color: z.string().optional(),
});

export const initialAvatarState: StoredAvatar = null;

export const defaultAvatar: ResolvedAvatar = {
  icon: DEFAULT_AVATAR_ICON_ID,
  color: DEFAULT_AVATAR_COLOR_ID,
};

const ICON_IDS = new Set<string>(AVATAR_ICON_IDS);
const COLOR_IDS = new Set<string>(AVATAR_COLOR_IDS);

export function isAvatarIconId(id: string): id is AvatarIconId {
  return ICON_IDS.has(id);
}

export function isAvatarColorId(id: string): id is AvatarColorId {
  return COLOR_IDS.has(id);
}

export function resolveAvatar(avatar: StoredAvatar): ResolvedAvatar {
  if (avatar === null) return defaultAvatar;
  return {
    icon: isAvatarIconId(avatar.icon) ? avatar.icon : DEFAULT_AVATAR_ICON_ID,
    color: isAvatarColorId(avatar.color) ? avatar.color : DEFAULT_AVATAR_COLOR_ID,
  };
}
