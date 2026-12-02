import type { UserId } from "@domain/entity-client-identity";
import type { SettingsPort, UpdateOf } from "@features/flow-settings";
import type { DebugResolvedDestination } from "./logic/resolveDestination";
import type {
  PostOnboardingToolDevice,
  PostOnboardingToolRecoverState,
} from "./model/postOnboardingToolVocabulary";

/** The Recover deeplinks environment the app's Recover feature flag points to. */
export type RecoverDeeplinksEnvironment = Readonly<{
  id: string | undefined;
  isProd: boolean;
}>;

export type SettingsDebugValues = Readonly<{
  userId: UserId;
  jsEngine?: "Hermes" | "Jsc";
  /** Whether the analytics console overlay is shown. */
  analyticsConsole: boolean;
  /** Whether the floating theme switcher is shown. */
  themeToggle: boolean;
  /** Undefined when the app has no Recover feature flag: the row is hidden. */
  recoverDeeplinks: RecoverDeeplinksEnvironment | undefined;
  /** Whether the device mock server transport is on. Undefined when the app has none: the row is hidden. */
  mockServerTransport?: boolean;
}>;

export type SettingsDebugUpdate = UpdateOf<{
  analyticsConsole: boolean;
  themeToggle: boolean;
  recoverDeeplinks: boolean;
  mockServerTransport: boolean;
}>;

/** The port the app provides to the Debug section. */
export type SettingsDebugPort = SettingsPort<SettingsDebugValues, SettingsDebugUpdate>;

/** The app opens a destination its own way: a route on mobile, an address on desktop. */
export type DebugNavigationPort = Readonly<{
  open: (destination: DebugResolvedDestination) => void;
}>;

export type DebugPort = Readonly<{
  navigation: DebugNavigationPort;
  settings: SettingsDebugPort;
}>;

/** What the app provides to the post-onboarding tool. An optional capability hides its rows. */
export type PostOnboardingToolPort = Readonly<{
  onboardingDate: Date | null;
  startPostOnboarding: (
    input: Readonly<{ device: PostOnboardingToolDevice; mock: boolean }>,
  ) => void;
  setOnboardingDate: (onboardingDate: Date | null) => void;
  openHub?: () => void;
  setRecoverState?: (state: PostOnboardingToolRecoverState) => void;
}>;
