import { UserId } from "@domain/entity-client-identity";
import type {
  DebugPort,
  MockAccountsToolPort,
  PostOnboardingToolPort,
  SettingsDebugPort,
  SettingsDebugValues,
} from "../ports";
import type { AddAccountToolPort } from "../screens/AddAccountTool/AddAccountTool.types";
import type { DeviceOnboardingQaToolPort } from "../screens/DeviceOnboardingQaTool/DeviceOnboardingQaTool.types";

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
      forceProvider: 1,
      eip1559MinimumFeesGate: true,
      eip1559PriorityFeeLowerGate: 0.85,
      eip1559BaseFeeMultiplier: 1.6,
      networkLogs: false,
      ...overrides,
    },
    restoreSettings: jest.fn(),
    forgetDevices: jest.fn(),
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

export const FAKE_MOCK_ACCOUNTS_CURRENCIES = [
  { id: "bitcoin", name: "Bitcoin", ticker: "BTC" },
  { id: "ethereum", name: "Ethereum", ticker: "ETH" },
  { id: "solana", name: "Solana", ticker: "SOL" },
];

export function createFakeMockAccountsToolPort(
  overrides: Partial<MockAccountsToolPort> = {},
): MockAccountsToolPort {
  return {
    currencies: FAKE_MOCK_ACCOUNTS_CURRENCIES,
    stablecoinAccountsCount: 7,
    stockAccounts: { count: 3, isLoading: false },
    generate: jest.fn().mockResolvedValue(1),
    ...overrides,
  };
}

export function createFakeAddAccountToolPort(
  overrides: Partial<AddAccountToolPort> = {},
): AddAccountToolPort {
  return {
    currencies: [
      { id: "bitcoin", name: "Bitcoin" },
      { id: "ethereum", name: "Ethereum" },
    ],
    ...overrides,
  };
}

export function createFakeDeviceOnboardingQaToolPort(
  overrides: Partial<DeviceOnboardingQaToolPort> = {},
): DeviceOnboardingQaToolPort {
  return {
    dmk: null,
    connector: { connect: jest.fn() },
    createPorts: jest.fn(),
    releaseRejectedConnection: jest.fn(),
    initialMachineInputs: {
      offerSync: false,
      connectSeededDevice: false,
      connectUnseededDevice: false,
    },
    isReadOnly: true,
    useRunHost: () => undefined,
    useExitHandler: () => () => undefined,
    ...overrides,
  };
}
