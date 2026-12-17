import type { z } from "zod";
import type { AVATAR_COLOR_IDS, AVATAR_ICON_IDS } from "./constants";
import type { AvatarStateSchema } from "./schema";

export type AvatarIconId = (typeof AVATAR_ICON_IDS)[number];
export type AvatarColorId = (typeof AVATAR_COLOR_IDS)[number];

export type ResolvedAvatar = Readonly<{ icon: AvatarIconId; color: AvatarColorId }>;

export type AvatarState = Readonly<z.infer<typeof AvatarStateSchema>>;

export type StoredAvatar = AvatarState | null;
