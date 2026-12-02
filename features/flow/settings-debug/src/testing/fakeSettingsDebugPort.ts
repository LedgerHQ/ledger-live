import { UserId } from "@domain/entity-client-identity";
import type {
  DebugPort,
  PostOnboardingToolPort,
  SettingsDebugPort,
  SettingsDebugValues,
} from "../ports";

export const FAKE_USER_ID = "user-id-123";

export function createFakeSettingsDebugPort(
  overrides: Partial<Omit<SettingsDebugValues, "userId">> = {},
): SettingsDebugPort {
  return {
    values: {
      userId: UserId.fromString(FAKE_USER_ID),
      analyticsConsole: false,
      themeToggle: false,
      recoverDeeplinks: { id: "protect-simu", isProd: false },
      mockServerTransport: false,
      ...overrides,
    },
    setValue: jest.fn(),
  };
}

export function createFakeDebugPort() {
  const open = jest.fn();
  const settings = createFakeSettingsDebugPort();
  const port: DebugPort = { navigation: { open }, settings };
  return { port, open, settings };
}

export function createFakePostOnboardingToolPort(
  overrides: Partial<PostOnboardingToolPort> = {},
): PostOnboardingToolPort {
  return {
    onboardingDate: null,
    startPostOnboarding: jest.fn(),
    setOnboardingDate: jest.fn(),
    openHub: jest.fn(),
    setRecoverState: jest.fn(),
    ...overrides,
  };
}
