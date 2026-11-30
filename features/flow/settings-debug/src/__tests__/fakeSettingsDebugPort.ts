import { UserId } from "@domain/entity-client-identity";
import type { SettingsDebugPort } from "../ports";

export const FAKE_USER_ID = "user-id-123";

export function createFakeSettingsDebugPort(): SettingsDebugPort {
  return {
    values: { userId: UserId.fromString(FAKE_USER_ID) },
    setValue: jest.fn(),
  };
}
