import { AvatarStateSchema } from "./schema";
import type { AvatarState } from "./types";

export function mockAvatar(overrides: Partial<AvatarState> = {}): AvatarState {
  return AvatarStateSchema.parse({ icon: "beer", color: "yellow", ...overrides });
}
