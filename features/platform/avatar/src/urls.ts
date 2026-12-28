import {
  initialAvatarState,
  resolveAvatar,
  type AvatarColorId,
  type AvatarIconId,
  type ResolvedAvatar,
} from "@domain/entity-avatar";

export const LW_ICONS_CDN_URL = "https://lw-icons.ledger.com/cdn";

const AVATAR_CDN_BASE_URL = `${LW_ICONS_CDN_URL}/Avatars/v1/192x192`;

export function getAvatarUrl({ icon, color }: ResolvedAvatar): string {
  return `${AVATAR_CDN_BASE_URL}/${color}/${icon}.png`;
}

export function getDefaultAvatarUrl(): string {
  return getAvatarUrl(resolveAvatar(initialAvatarState));
}

export function getAvatarIconThumbnailUrl(icon: AvatarIconId): string {
  return `${AVATAR_CDN_BASE_URL}/white/${icon}.png`;
}

export function getAvatarColorSwatchUrl(color: AvatarColorId): string {
  return `${AVATAR_CDN_BASE_URL}/backgrounds/${color}.png`;
}
