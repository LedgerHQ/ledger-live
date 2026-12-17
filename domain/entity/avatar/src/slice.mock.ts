import { mockAvatar } from "./schema.mock";
import type { AvatarState, StoredAvatar } from "./types";

export function mockAvatarSliceState(overrides: Partial<AvatarState> = {}): StoredAvatar {
  return mockAvatar(overrides);
}
