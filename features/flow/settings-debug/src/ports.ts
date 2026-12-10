import type { UserId } from "@domain/entity-client-identity";
import type { SettingsPort, UpdateOf } from "@features/flow-settings";
import type { DebugResolvedDestination } from "./logic/resolveDestination";
import type { MockAccountsCurrency, MockAccountsRequest } from "./model/mockAccountsToolVocabulary";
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
  /** Whether the JS thread monitor overlay is shown. Undefined when the app has none: the row is hidden. */
  jsThreadMonitor?: boolean;
  /** Whether the experimental header is hidden. Undefined when the app has none: the row is hidden. */
  hideExperimentalHeader?: boolean;
  /** `SCAN_FOR_INVALID_PATHS`. Undefined when the app has none: the row is hidden. */
  extendedAccountSearch?: boolean;
  /** `FORCE_PROVIDER`, the My Ledger app provider. */
  forceProvider: number;
  /** `EIP1559_MINIMUM_FEES_GATE`: whether a too low priority fee is refused. */
  eip1559MinimumFeesGate: boolean;
  /** `EIP1559_PRIORITY_FEE_LOWER_GATE`, a ratio of the estimated priority fee, between 0 and 1. */
  eip1559PriorityFeeLowerGate: number;
  /** `EIP1559_BASE_FEE_MULTIPLIER`, applied to the base fee of `maxFeePerGas`, between 0 and 10. */
  eip1559BaseFeeMultiplier: number;
  /** `ENABLE_NETWORK_LOGS`. */
  networkLogs: boolean;
}>;

export type SettingsDebugUpdate = UpdateOf<{
  analyticsConsole: boolean;
  themeToggle: boolean;
  recoverDeeplinks: boolean;
  mockServerTransport: boolean;
  jsThreadMonitor: boolean;
  hideExperimentalHeader: boolean;
  extendedAccountSearch: boolean;
  forceProvider: number;
  eip1559MinimumFeesGate: boolean;
  eip1559PriorityFeeLowerGate: number;
  eip1559BaseFeeMultiplier: number;
  networkLogs: boolean;
}>;

/** The port the app provides to the Debug section. A missing action hides its row. */
export type SettingsDebugPort = SettingsPort<SettingsDebugValues, SettingsDebugUpdate> &
  Readonly<{
    /** Sets the app as if the onboarding was never completed, then restarts it. */
    resetOnboardingState?: () => void;
    /** Sets the app as if the onboarding was completed, then restarts it. */
    skipOnboarding?: () => void;
    restoreSettings: () => void;
    forgetDevices: () => void;
  }>;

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

/** What the app provides to the mock accounts tool, desktop only. */
export type MockAccountsToolPort = Readonly<{
  /** The currencies the custom generation offers, in display order. */
  currencies: readonly MockAccountsCurrency[];
  stablecoinAccountsCount: number;
  stockAccounts: Readonly<{ count: number; isLoading: boolean }>;
  /** Replaces the accounts of the wallet and resolves with how many it generated. */
  generate: (request: MockAccountsRequest) => Promise<number>;
}>;
