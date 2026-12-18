import { z } from "zod";
import { DEFAULT_AVATAR_COLOR_ID, DEFAULT_AVATAR_ICON_ID } from "./constants";
import type {
  AvatarCatalogue,
  AvatarColorId,
  AvatarIconId,
  ResolvedAvatar,
  StoredAvatar,
} from "./types";

export const AvatarIconIdSchema = z.string().brand<"AvatarIconId">();
export const AvatarColorIdSchema = z.string().brand<"AvatarColorId">();

export const AvatarStateSchema = z.object({
  icon: AvatarIconIdSchema,
  color: AvatarColorIdSchema,
});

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
  icon: AvatarIconIdSchema.parse(DEFAULT_AVATAR_ICON_ID),
  color: AvatarColorIdSchema.parse(DEFAULT_AVATAR_COLOR_ID),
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

export function isAvatarIconId(id: string, catalogue: AvatarCatalogue): id is AvatarIconId {
  return idSetsOf(catalogue).icons.has(id);
}

export function isAvatarColorId(id: string, catalogue: AvatarCatalogue): id is AvatarColorId {
  return idSetsOf(catalogue).colors.has(id);
}

export function resolveAvatar(avatar: StoredAvatar, catalogue?: AvatarCatalogue): ResolvedAvatar {
  if (avatar === null) return defaultAvatar;
  if (catalogue === undefined) return { icon: avatar.icon, color: avatar.color };
  return {
    icon: isAvatarIconId(avatar.icon, catalogue) ? avatar.icon : defaultAvatar.icon,
    color: isAvatarColorId(avatar.color, catalogue) ? avatar.color : defaultAvatar.color,
  };
}
