import type { z } from "zod";
import type { AvatarStateSchema } from "./schema";

export type AvatarIconId = string;
export type AvatarColorId = string;

export type AvatarCatalogue = Readonly<{
  icons: readonly AvatarIconId[];
  colors: readonly AvatarColorId[];
}>;

export type ResolvedAvatar = Readonly<{ icon: AvatarIconId; color: AvatarColorId }>;

export type AvatarState = Readonly<z.infer<typeof AvatarStateSchema>>;

export type StoredAvatar = AvatarState | null;
