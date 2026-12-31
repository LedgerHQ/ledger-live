import type { z } from "zod";
import type { AvatarColorIdSchema, AvatarIconIdSchema, AvatarStateSchema } from "./schema";

export type AvatarIconId = z.infer<typeof AvatarIconIdSchema>;
export type AvatarColorId = z.infer<typeof AvatarColorIdSchema>;

export type AvatarCatalogue = Readonly<{
  icons: readonly string[];
  colors: readonly string[];
}>;

export type ResolvedAvatar = Readonly<{ icon: AvatarIconId; color: AvatarColorId }>;

export type AvatarState = Readonly<z.infer<typeof AvatarStateSchema>>;

export type StoredAvatar = AvatarState | null;
