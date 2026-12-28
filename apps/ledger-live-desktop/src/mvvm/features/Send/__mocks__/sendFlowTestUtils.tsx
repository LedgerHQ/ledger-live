import React from "react";
import { render, screen, waitFor, act, withFlagOverrides } from "tests/testSetup";
import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Contact } from "@domain/entity-contact";
import type { Account, AccountLike, SignedOperation } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { BalanceTypeConfig } from "@ledgerhq/live-common/bridge/descriptor/types";
import type { SponsoredCoinApi } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsored";
import { RENT_PAID_ONLY } from "@ledgerhq/live-common/flows/send/sponsored/fixtures/rent";
import { IDLE_SPONSORED_STATE } from "@ledgerhq/live-common/flows/send/sponsored/fixtures/state";
import type { Broadcast } from "@ledgerhq/live-common/flows/send/sponsored/sendSponsoredTransfer";
import type {
  ApprovedSponsoredOffer,
  SponsoredState,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import { TRON_USDT_FEE_ASSET } from "../screens/Recipient/__integrations__/__fixtures__/accounts";
import type { CounterValuesStateRaw } from "@domain/entity-market-countervalues";
import { SendWorkflow } from "../index";

export { screen, waitFor, act };

type SupportedMockFamily = "bitcoin" | "evm" | "tron";
type EvmTransaction = Extract<Transaction, { family: "evm" }>;
type BtcTransaction = Extract<Transaction, { family: "bitcoin" }>;
type TronTransaction = Extract<Transaction, { family: "tron" }>;

export type MockTransactionStatus = {
  errors: Record<string, Error>;
  warnings: Record<string, Error>;
  estimatedFees?: BigNumber;
  txOutputs?: ReadonlyArray<{ isChange: boolean; value: BigNumber }>;
};

let mockBridgeRecipientValidation = { errors: {}, warnings: {}, isLoading: false };
let mockDeviceActionResult: unknown = null;
let mockScannedCode = "";
let mockContacts: readonly Contact[] = [];
let mockContactsFeatureEnabled = false;
let mockBalanceTypeConfig: BalanceTypeConfig | null = null;
let mockCoinFamily: Record<string, unknown> = {};

const mockSetTransaction = jest.fn();
const mockUpdateTransaction = jest.fn();
const mockSetAccount = jest.fn();
const mockUpdateAccount = jest.fn();
const mockRecentAddressesStore = {
  getAddresses: jest.fn(() => []),
  addAddress: jest.fn(),
  removeAddress: jest.fn(),
};

export const VALID_EVM_RECIPIENT = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd";
export const VALID_BTC_RECIPIENT = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
export const VALID_XRP_RECIPIENT = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";

export const createResolvedStatus = (
  errors: Record<string, Error> = {},
  overrides?: Partial<MockTransactionStatus>,
): MockTransactionStatus => ({
  errors,
  warnings: {},
  estimatedFees: new BigNumber(0),
  ...overrides,
});

const defaultEvmTransaction: EvmTransaction = {
  family: "evm",
  mode: "send",
  amount: new BigNumber(0),
  recipient: "",
  useAllAmount: false,
  subAccountId: null,
  nonce: 0,
  gasLimit: new BigNumber(21000),
  chainId: 1,
  type: 2,
  maxFeePerGas: new BigNumber(0),
  maxPriorityFeePerGas: new BigNumber(0),
  feesStrategy: "medium",
};

export const createMinimalEvmTransaction = (overrides?: Partial<EvmTransaction>): Transaction => {
  const { gasPrice: _g, mode: _m, nft: _nft, ...rest } = overrides ?? {};
  const tx: EvmTransaction = {
    ...defaultEvmTransaction,
    ...rest,
    type: 2,
    mode: "send",
    nft: undefined,
  };
  return tx;
};

const defaultBtcTransaction: BtcTransaction = {
  family: "bitcoin",
  amount: new BigNumber(0),
  recipient: "",
  useAllAmount: false,
  feesStrategy: "medium",
  feePerByte: new BigNumber(10),
  networkInfo: null,
  rbf: false,
  utxoStrategy: { strategy: 0, excludeUTXOs: [] },
};

export const createMinimalBtcTransaction = (overrides?: Partial<BtcTransaction>): Transaction => ({
  ...defaultBtcTransaction,
  ...overrides,
});

const defaultTronTransaction: TronTransaction = {
  family: "tron",
  mode: "send",
  amount: new BigNumber(0),
  recipient: "",
  useAllAmount: false,
  subAccountId: null,
};

export const createMinimalTronTransaction = (
  overrides?: Partial<TronTransaction>,
): Transaction => ({
  ...defaultTronTransaction,
  ...overrides,
});

const transactionFactories: Record<SupportedMockFamily, () => Transaction> = {
  bitcoin: createMinimalBtcTransaction,
  evm: createMinimalEvmTransaction,
  tron: createMinimalTronTransaction,
};

let mockTransaction: Transaction = createMinimalEvmTransaction();
let mockStatus: MockTransactionStatus = createResolvedStatus();
let mockBridgePending = false;
let mockStatusResolver: ((transaction: Transaction) => MockTransactionStatus) | null = null;
let mockBridgeStatusResolver: ((transaction: Transaction) => MockTransactionStatus) | null = null;

const getResolvedStatus = (transaction: Transaction) =>
  mockStatusResolver ? mockStatusResolver(transaction) : mockStatus;

export const resetBridgeState = (family: SupportedMockFamily) => {
  mockTransaction = transactionFactories[family]();
  mockStatus = createResolvedStatus();
  mockBridgePending = false;
  mockStatusResolver = null;
  mockBridgeStatusResolver = null;
};

export const setMockTransaction = (transaction: Transaction) => {
  mockTransaction = transaction;
};

export const setMockStatus = (status: MockTransactionStatus) => {
  mockStatus = status;
};

export const setMockStatusResolver = (
  resolver: ((transaction: Transaction) => MockTransactionStatus) | null,
) => {
  mockStatusResolver = resolver;
};

export const setMockBridgeStatusResolver = (
  resolver: ((transaction: Transaction) => MockTransactionStatus) | null,
) => {
  mockBridgeStatusResolver = resolver;
};

export const setMockBridgeRecipientValidation = (
  validation: typeof mockBridgeRecipientValidation,
) => {
  mockBridgeRecipientValidation = validation;
};

export const setMockDeviceActionResult = (result: unknown) => {
  mockDeviceActionResult = result;
};

export const setMockScannedCode = (code: string) => {
  mockScannedCode = code;
};

export const setMockContacts = (contacts: readonly Contact[], isEnabled = true) => {
  mockContacts = contacts;
  mockContactsFeatureEnabled = isEnabled;
};

export const setMockBalanceTypeConfig = (config: BalanceTypeConfig | null) => {
  mockBalanceTypeConfig = config;
};

export const setMockLLDCoinFamily = (family: Record<string, unknown> = {}) => {
  mockCoinFamily = family;
};

let mockSponsoredApi: SponsoredCoinApi | null = null;
const mockSponsoredIntent: unknown = { kind: "mock-sponsored-intent" };

function fakeSponsoredSeam(overrides: Partial<SponsoredCoinApi> = {}): SponsoredCoinApi {
  return {
    feeOptionId: "tronify",
    providerName: "Tronify",
    providerTermsUrl: "https://tronify.example/terms",
    waivesErrorKeys: ["gasLimit"],
    waivesWarningKeys: ["amount"],
    reservationDedupKey: jest.fn().mockReturnValue("1.5"),
    listFeeOptions: jest.fn().mockResolvedValue([]),
    estimateSponsoredFeeQuote: jest.fn().mockResolvedValue({
      feeAsset: TRON_USDT_FEE_ASSET,
      value: 0n,
      originalValue: 0n,
      networkFees: { rentPayment: 0n, transfer: 0n },
      topUp: { total: 0n, forPayment: 0n },
    }),
    checkEligibility: jest.fn().mockResolvedValue("allowed"),
    paysFeeIn: jest.fn().mockReturnValue(true),
    buildEnergyRentRequest: jest.fn().mockResolvedValue({
      payerAddress: "TPayerAddress",
      receiverAddress: "TReceiverAddress",
      energy: 1000n,
      durationSeconds: 60,
    }),
    craftEnergyRentTransaction: jest.fn(),
    classifyRentOrderError: jest.fn().mockReturnValue(null),
    submitEnergyRentPayment: jest.fn().mockResolvedValue(undefined),
    readRentDelivery: jest.fn().mockResolvedValue(RENT_PAID_ONLY),
    readRentSettlement: jest.fn().mockResolvedValue("open"),
    checkSponsoredTransfer: jest.fn().mockResolvedValue({ status: "ready", burn: 0n }),
    describeSentTransfer: jest
      .fn()
      .mockReturnValue({ txId: "txC", rawDataHex: "0a02", expiresAt: Number.MAX_SAFE_INTEGER }),
    readSentTransfer: jest.fn().mockResolvedValue("unknown"),
    isEnergyDelivered: jest.fn().mockResolvedValue(false),
    getEnergyRentSignaturePayload: jest
      .fn()
      .mockReturnValue({ toSign: "0a02abcd", paymentTxId: "txA" }),
    buildSignedEnergyRentTransaction: jest.fn().mockReturnValue({}),
    rentPayment: jest.fn().mockReturnValue({ asset: TRON_USDT_FEE_ASSET, amount: 0n }),
    ...overrides,
  };
}

export const setMockSponsoredSeam = (overrides: Partial<SponsoredCoinApi>) => {
  mockSponsoredApi = fakeSponsoredSeam(overrides);
};

export const resetSendFlowTestState = (family: SupportedMockFamily = "evm") => {
  jest.clearAllMocks();
  resetBridgeState(family);
  setMockDeviceActionResult(null);
  setMockBridgeRecipientValidation({ errors: {}, warnings: {}, isLoading: false });
  setMockScannedCode("");
  setMockContacts([], false);
  setMockBalanceTypeConfig(null);
  setMockLLDCoinFamily();
  mockSponsoredApi = null;
  resetMockOrchestration();
};

jest.mock("~/renderer/families", () => ({
  useLLDCoinFamily: () => mockCoinFamily,
}));

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/sponsored", () => ({
  getSponsoredCoinApi: jest.fn(() => Promise.resolve(mockSponsoredApi)),
}));

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/buildIntent", () => ({
  buildGenericTransactionIntent: jest.fn(() => Promise.resolve(mockSponsoredIntent)),
}));

// Fake orchestration: the real one's POLLING setInterval stops act() settling. Must start IDLE:
// useSponsoredPhaseNavigator routes any other phase on mount, sponsored or not.
let mockOrchestrationState = IDLE_SPONSORED_STATE;
let mockOrchestrationSetState: ((state: SponsoredState) => void) | null = null;

export const mockSponsoredOrchestrationActions = {
  approveOffer: jest.fn((offer: ApprovedSponsoredOffer) =>
    setMockOrchestrationState({ reviewedOffer: offer }),
  ),
  craftRent: jest.fn(() => Promise.resolve()),
  startRentPayment: jest.fn(() => Promise.resolve()),
  sendTransfer: jest.fn(
    (signedOperation: SignedOperation, _paymentTxId: unknown, broadcast: Broadcast) =>
      broadcast(signedOperation),
  ),
  onTransferSuccess: jest.fn(),
  onTransferError: jest.fn(),
  retry: jest.fn(),
  reset: jest.fn(),
};

/** Call inside act(): re-renders the mounted mocked hook. */
export const setMockOrchestrationState = (patch: Partial<SponsoredState>) => {
  mockOrchestrationState = { ...mockOrchestrationState, ...patch };
  mockOrchestrationSetState?.(mockOrchestrationState);
};

const resetMockOrchestration = () => {
  mockOrchestrationState = IDLE_SPONSORED_STATE;
  mockOrchestrationSetState = null;
};

jest.mock("@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendOrchestration", () => ({
  useSponsoredSendOrchestration: () => {
    const [state, setState] = React.useState(mockOrchestrationState);
    mockOrchestrationSetState = setState;
    return { state, actions: mockSponsoredOrchestrationActions };
  },
}));

jest.mock("@ledgerhq/live-common/market/state-manager/api", () => ({
  marketApi: {
    reducerPath: "marketApi",
    reducer: (state = {}) => state,
    middleware: () => (next: (action: unknown) => unknown) => (action: unknown) => next(action),
  },
}));

jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction", () =>
  jest.fn(() => {
    const [transaction, setTransactionState] = React.useState(mockTransaction);
    const status = React.useMemo(() => getResolvedStatus(transaction), [transaction]);

    const setTransaction = (nextTransaction: Transaction) => {
      mockTransaction = nextTransaction;
      mockSetTransaction(nextTransaction);
      setTransactionState(nextTransaction);
    };

    const updateTransaction = (updater: (transaction: Transaction) => Transaction) => {
      mockUpdateTransaction(updater);
      setTransactionState(previousTransaction => {
        const nextTransaction = updater(previousTransaction);
        mockTransaction = nextTransaction;
        return nextTransaction;
      });
    };

    return {
      transaction,
      setTransaction,
      updateTransaction,
      status,
      bridgeError: null,
      bridgePending: mockBridgePending,
      setAccount: mockSetAccount,
      updateAccount: mockUpdateAccount,
    };
  }),
);

const mockBridgeUpdateTransaction = jest.fn(
  (transaction: Transaction, patch: Partial<Transaction>) => ({
    ...transaction,
    ...patch,
  }),
);
const mockPrepareTransaction = jest.fn((_account: unknown, tx: Transaction) => Promise.resolve(tx));
const mockGetTransactionStatus = jest.fn((_account: unknown, transaction: Transaction) =>
  Promise.resolve(mockBridgeStatusResolver ? mockBridgeStatusResolver(transaction) : mockStatus),
);

jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  getAccountBridge: jest.fn(() => {
    const bridge = {
      createTransaction: () => ({ ...mockTransaction }),
      updateTransaction: mockBridgeUpdateTransaction,
      prepareTransaction: mockPrepareTransaction,
      getTransactionStatus: mockGetTransactionStatus,
      estimateMaxSpendable: jest.fn(() => Promise.resolve(new BigNumber("1000000000000000000"))),
    };
    return Object.assign(Promise.resolve(bridge), { status: "fulfilled", value: bridge });
  }),
  getCurrencyBridge: jest.fn(() => {
    const bridge = {};
    return Object.assign(Promise.resolve(bridge), { status: "fulfilled", value: bridge });
  }),
  getAccountBridgeByFamily: jest.fn(async () => ({
    validateAddress: jest.fn(async () => true),
  })),
}));

jest.mock("@ledgerhq/live-common/bridge/impl", () => ({
  getAccountBridge: jest.fn(() => {
    const bridge = {
      createTransaction: () => ({ ...mockTransaction }),
      updateTransaction: mockBridgeUpdateTransaction,
      prepareTransaction: mockPrepareTransaction,
      getTransactionStatus: mockGetTransactionStatus,
      estimateMaxSpendable: jest.fn(() => Promise.resolve(new BigNumber("1000000000000000000"))),
    };
    return Object.assign(Promise.resolve(bridge), { status: "fulfilled", value: bridge });
  }),
  getCurrencyBridge: jest.fn(() => {
    const bridge = {};
    return Object.assign(Promise.resolve(bridge), { status: "fulfilled", value: bridge });
  }),
  getAccountBridgeByFamily: jest.fn(async () => ({
    validateAddress: jest.fn(async () => true),
  })),
}));

jest.mock("@ledgerhq/domain-service/hooks/index", () => ({
  DomainServiceProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useDomain: jest.fn(() => ({ status: "idle", resolutions: [] })),
}));

jest.mock("@ledgerhq/ledger-wallet-framework/sanction/index", () => ({
  isAddressSanctioned: jest.fn(() => Promise.resolve(false)),
}));

jest.mock("@ledgerhq/live-common/flows/send/recipient/hooks/useBridgeRecipientValidation", () => ({
  useBridgeRecipientValidation: jest.fn(() => mockBridgeRecipientValidation),
}));

jest.mock("@ledgerhq/live-common/bridge/descriptor/send/features", () => {
  const actual = jest.requireActual("@ledgerhq/live-common/bridge/descriptor/send/features");
  return {
    ...actual,
    sendFeatures: {
      ...actual.sendFeatures,
      hasBalanceTypeStep: jest.fn(() => mockBalanceTypeConfig !== null),
      getBalanceTypeConfig: jest.fn(() => mockBalanceTypeConfig),
    },
  };
});

jest.mock("@features/platform-contacts", () => ({
  ...jest.requireActual("@features/platform-contacts"),
  useContacts: () => mockContacts,
  useContactsFeature: () => ({
    isEnabled: mockContactsFeatureEnabled,
    showNewBadge: false,
    eligibleAddressFamilies: ["evm"],
  }),
}));

jest.mock("@features/platform-contacts/device");

jest.mock("@ledgerhq/live-common/account/index", () => {
  const actual = jest.requireActual("@ledgerhq/live-common/account/index");
  return {
    ...actual,
    getRecentAddressesStore: () => mockRecentAddressesStore,
  };
});

jest.mock("~/renderer/components/DeviceAction", () => {
  const MockDeviceAction = ({
    onResult,
  }: {
    onResult: (r: unknown) => void;
    Result: React.FC<unknown>;
  }) => {
    React.useEffect(() => {
      if (mockDeviceActionResult) {
        onResult(mockDeviceActionResult);
      }
    }, [onResult]);
    return <div>Waiting for device...</div>;
  };
  return { __esModule: true, default: MockDeviceAction };
});

// jsdom has no camera: stub the scanner panel with a button that emits a scanned code
jest.mock("../screens/Recipient/components/RecipientQrScanner", () => {
  const MockRecipientQrScanner = ({ onPick }: { onPick: (code: string) => void }) => (
    <div data-testid="send-recipient-qr-scanner">
      <button type="button" data-testid="mock-qrcode-pick" onClick={() => onPick(mockScannedCode)}>
        camera
      </button>
    </div>
  );
  return { RecipientQrScanner: MockRecipientQrScanner };
});

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useTransactionAction: jest.fn(() => jest.fn()),
  useRawTransactionAction: jest.fn(() => jest.fn()),
}));

const mockStableBroadcast = jest.fn(() =>
  Promise.resolve({
    id: "op-1",
    hash: "0xabc",
    type: "OUT",
    value: new BigNumber(1000),
    fee: new BigNumber(100),
    senders: ["sender"],
    recipients: ["recipient"],
    accountId: "mock-account-id",
    date: new Date(),
    blockHeight: null,
    blockHash: null,
    extra: {},
  }),
);

jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => ({
  useBroadcast: jest.fn(() => mockStableBroadcast),
}));

const ethCurrency = getCryptoCurrencyById("ethereum");
const btcCurrency = getCryptoCurrencyById("bitcoin");
const xrpCurrency = getCryptoCurrencyById("ripple");

export const createEthereumAccount = (overrides?: Partial<Account>): Account => {
  const account = genAccount("send-integration-test");
  return {
    ...account,
    id: "mock-account-id",
    freshAddress: "0x1234567890abcdef1234567890abcdef12345678",
    balance: new BigNumber("1000000000000000000"),
    spendableBalance: new BigNumber("1000000000000000000"),
    currency: ethCurrency,
    ...overrides,
  };
};

export const createBitcoinAccount = (overrides?: Partial<Account>): Account => {
  const account = genAccount("send-bitcoin-integration-test");
  return {
    ...account,
    id: "mock-bitcoin-account-id",
    freshAddress: "bc1qk9we6m4zw6h7t5x9dp4f5fux0rlq2l9r2z6h6m",
    balance: new BigNumber("100000000"),
    spendableBalance: new BigNumber("100000000"),
    currency: btcCurrency,
    ...overrides,
  };
};

export const createRippleAccount = (overrides?: Partial<Account>): Account => {
  const account = genAccount("send-ripple-integration-test", { currency: xrpCurrency });
  return {
    ...account,
    id: "mock-ripple-account-id",
    freshAddress: "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
    balance: new BigNumber("100000000"),
    spendableBalance: new BigNumber("100000000"),
    currency: xrpCurrency,
    ...overrides,
  };
};

const tronCurrency = getCryptoCurrencyById("tron");

export const VALID_TRON_RECIPIENT = "TWKsL6EqQgQXqhq6cJnP2sQrbUdRJDvUCX";

export const createTronAccount = (overrides?: Partial<Account>): Account => {
  const account = genAccount("send-tron-integration-test");
  return {
    ...account,
    id: "mock-tron-account-id",
    freshAddress: "TLsV52sRDL79HXGGm9yzwKibb6BeruhUzy",
    balance: new BigNumber("100000000"),
    spendableBalance: new BigNumber("100000000"),
    currency: tronCurrency,
    ...overrides,
  };
};

export const renderSendFlow = (
  account: AccountLike,
  params: Omit<NonNullable<React.ComponentProps<typeof SendWorkflow>["params"]>, "account"> = {},
  contacts: readonly Contact[] = [],
  options?: {
    flags?: Parameters<typeof withFlagOverrides>[0];
    initialCountervalues?: CounterValuesStateRaw;
  },
) =>
  render(<SendWorkflow isOpen onClose={jest.fn()} params={{ account, ...params }} />, {
    initialState: {
      // A token account is stored under its parent.
      accounts: [account.type === "Account" ? account : params.parentAccount].filter(
        (stored): stored is Account => stored !== undefined,
      ),
      contacts: { contacts: [...contacts] },
      settings: {
        counterValueExchange: "BINANCE",
        currenciesSettings: {},
      },
      settingsCurrency: { counterValue: "USD" },
      ...(options?.flags ? withFlagOverrides(options.flags) : {}),
    },
    // Insufficient funds offers Get funds only for a currency the Buy catalog (tests/handlers/buy.ts) lists.
    withRampCatalog: true,
    initialCountervalues: options?.initialCountervalues,
  });

export async function navigateToAmountScreen(
  user: ReturnType<typeof render>["user"],
  recipient = VALID_EVM_RECIPIENT,
) {
  const recipientInput = await screen.findByTestId("send-recipient-input");
  await user.type(recipientInput, recipient);
  const matchedButton = await screen.findByTestId("send-matched-address-button");
  await user.click(matchedButton);
  expect(await screen.findByTestId("send-amount-step")).toBeVisible();
}

export async function openFeeMenu(user: ReturnType<typeof render>["user"]) {
  await user.click(screen.getByTestId("send-network-fees-menu-trigger"));
}

export async function openCustomFeesScreen(user: ReturnType<typeof render>["user"]) {
  await openFeeMenu(user);
  await user.click(await screen.findByTestId("send-custom-fees-menu-item"));
}

export async function openCoinControlScreen(user: ReturnType<typeof render>["user"]) {
  await openFeeMenu(user);
  await user.click(await screen.findByTestId("send-coin-control-fees-menu-item"));
}
