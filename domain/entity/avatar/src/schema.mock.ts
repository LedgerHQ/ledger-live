import type { z } from "zod";
import { AvatarStateSchema } from "./schema";
import type { AvatarState } from "./types";

export function mockAvatar(
  overrides: Partial<z.input<typeof AvatarStateSchema>> = {},
): AvatarState {
  return AvatarStateSchema.parse({ icon: "beer", color: "yellow", ...overrides });
}
