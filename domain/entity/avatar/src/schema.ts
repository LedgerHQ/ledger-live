import { z } from "zod";
import {
  AVATAR_COLOR_IDS,
  AVATAR_ICON_IDS,
  DEFAULT_AVATAR_COLOR_ID,
  DEFAULT_AVATAR_ICON_ID,
} from "./constants";
import type { AvatarCatalogue, ResolvedAvatar, StoredAvatar } from "./types";

export const AvatarStateSchema = z.object({ icon: z.string(), color: z.string() });

export const AvatarDistantSchema = z.object({
  icon: z.string().optional(),
  color: z.string().optional(),
});

export const AvatarCatalogueSchema = z.object({
  icons: z.array(z.string()),
  colors: z.array(z.string()),
});

export const initialAvatarState: StoredAvatar = null;

export const defaultAvatar: ResolvedAvatar = {
  icon: DEFAULT_AVATAR_ICON_ID,
  color: DEFAULT_AVATAR_COLOR_ID,
};

export const defaultAvatarCatalogue: AvatarCatalogue = {
  icons: AVATAR_ICON_IDS,
  colors: AVATAR_COLOR_IDS,
};

const idSetsByCatalogue = new WeakMap<
  AvatarCatalogue,
  { icons: ReadonlySet<string>; colors: ReadonlySet<string> }
>();

function idSetsOf(catalogue: AvatarCatalogue) {
  const cached = idSetsByCatalogue.get(catalogue);
  if (cached) return cached;
  const idSets = { icons: new Set(catalogue.icons), colors: new Set(catalogue.colors) };
  idSetsByCatalogue.set(catalogue, idSets);
  return idSets;
}

export function isAvatarIconId(id: string, catalogue = defaultAvatarCatalogue): boolean {
  return idSetsOf(catalogue).icons.has(id);
}

export function isAvatarColorId(id: string, catalogue = defaultAvatarCatalogue): boolean {
  return idSetsOf(catalogue).colors.has(id);
}

export function resolveAvatar(
  avatar: StoredAvatar,
  catalogue = defaultAvatarCatalogue,
): ResolvedAvatar {
  if (avatar === null) return defaultAvatar;
  return {
    icon: isAvatarIconId(avatar.icon, catalogue) ? avatar.icon : DEFAULT_AVATAR_ICON_ID,
    color: isAvatarColorId(avatar.color, catalogue) ? avatar.color : DEFAULT_AVATAR_COLOR_ID,
  };
}
