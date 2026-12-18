import { mockAvatar } from "./schema.mock";
import type { z } from "zod";
import type { AvatarStateSchema } from "./schema";
import type { StoredAvatar } from "./types";

export function mockAvatarSliceState(
  overrides: Partial<z.input<typeof AvatarStateSchema>> = {},
): StoredAvatar {
  return mockAvatar(overrides);
}
