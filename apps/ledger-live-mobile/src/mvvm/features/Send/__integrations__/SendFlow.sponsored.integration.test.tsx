import * as React from "react";
import { Linking } from "react-native";
import { GlobalTooltipBottomSheet } from "@ledgerhq/lumen-ui-rnative";
import { NotEnoughGas } from "@ledgerhq/ledger-wallet-framework/errors";
import type { CounterValuesStateRaw } from "@domain/entity-market-countervalues";
import { startCountervaluesSync } from "@features/platform-market-countervalues";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { setEnv } from "@shared/env";
import { track } from "@shared/analytics";
import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  EnergyRentOrder,
  SponsoredCoinApi,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsored";
import {
  USDT_CONTRACT,
  USDT_FEE_ASSET,
  USDT_RENT_PAYMENT,
} from "@ledgerhq/live-common/flows/send/sponsored/fixtures/usdt";
import {
  holdRent,
  markRentSubmitted,
  resetRentsForTests,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { SponsoredTransferBlockedError } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredTransfer";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_FAILED,
  RENT_TERMS,
} from "@ledgerhq/live-common/flows/send/sponsored/fixtures/rent";
import {
  RENT_DELIVERY_TIMEOUT_MS,
  RENT_POLL_INTERVAL_MS,
} from "@ledgerhq/live-common/flows/send/sponsored/awaitRentedTransfer";
import { RENT_HOLD_REFRESH_INTERVAL_MS } from "@ledgerhq/live-common/flows/send/sponsored/usePendingRentDelivery";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { getPendingNativeSpent } from "@ledgerhq/live-common/bridge/generic-coin-framework/utils";
import {
  act,
  countervaluesTestUserSettings,
  renderWithReactQuery,
  screen,
  within,
  withFlagOverrides,
} from "@tests/test-renderer";
import type {
  Account,
  AccountLike,
  Operation,
  SignedOperation,
  TokenAccount,
} from "@ledgerhq/types-live";
import type { State } from "~/reducers/types";
import { SendFlowOrchestrator } from "../SendFlowOrchestrator";
import { SEND_FLOW_CONFIG } from "../constants";
import { RecipientScreen } from "../screens/Recipient";
import { AmountScreen } from "../screens/Amount";
import { CustomFeesScreen } from "../screens/CustomFees";
import { CoinControlScreen } from "../screens/CoinControl";
import { SignatureScreen } from "../screens/Signature";
import { ConfirmationScreen } from "../screens/Confirmation";
import { PaySuccessScreen } from "../screens/PaySuccess";
import { SEND_FLOW_STEP, type SendFlowStep } from "@ledgerhq/live-common/flows/send/types";
import type { StepRegistry } from "@ledgerhq/live-common/flows/wizard/types";

const tronCurrency = getCryptoCurrencyById("tron");
const RECIPIENT = genAccount("sponsored-recipient", {
  currency: tronCurrency,
  subAccountsCount: 0,
}).freshAddress;
const SPONSORED_FEE_OPTION_ID = "tronify";
const TRX_FEE_OPTION_ID = "tronify-trx";
const TRX_FEE_ASSET = { type: "native", unit: tronCurrency.units[0] } as const;
const TRX_RENT_PAYMENT = { asset: TRX_FEE_ASSET, amount: 2_000_000n };
const SPONSORED_TRANSFER = {
  family: "tron",
  sponsored: true,
  sponsoredBurn: "132000",
} as unknown as Operation["transactionRaw"];
const ONE_USDT = 1_000_000;
const PAYMENT_VALIDITY_MS = 6 * 60_000;
const NO_TOP_UP = { total: 0n, forPayment: 0n };

/** 1 TRX and 1 USDT are both worth $1. */
const DOLLAR_RATES: CounterValuesStateRaw = {
  status: {},
  "USD tron": { latest: 1 },
  "USD tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t": { latest: 1 },
};

const stepRegistry: StepRegistry<SendFlowStep> = {
  [SEND_FLOW_STEP.RECIPIENT]: RecipientScreen,
  [SEND_FLOW_STEP.RECENT_HISTORY]: () => null,
  [SEND_FLOW_STEP.AMOUNT]: AmountScreen,
  [SEND_FLOW_STEP.CUSTOM_FEES]: CustomFeesScreen,
  [SEND_FLOW_STEP.COIN_CONTROL]: CoinControlScreen,
  [SEND_FLOW_STEP.SIGNATURE]: SignatureScreen,
  [SEND_FLOW_STEP.CONFIRMATION]: ConfirmationScreen,
  [SEND_FLOW_STEP.PAY_SUCCESS]: PaySuccessScreen,
};

const HostStack = createNativeStackNavigator();

type ExecutorKind = "rent" | "transfer";

type ExecutorProps = Readonly<{
  enabled: boolean;
  intent: { input: { transaction: unknown } };
  intentComponentExtraProps: unknown;
  onIntentJobStateChanged: (jobState: { type: "signed"; signedOperation: SignedOperation }) => void;
  onIntentJobError: (error: unknown) => void;
  onUserCancel: () => void;
}>;

const mockExecutors: Partial<Record<ExecutorKind, ExecutorProps>> = {};

type Deferred = Readonly<{
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: Error) => void;
}>;

const noop = () => undefined;

function deferred(): Deferred {
  let resolve: () => void = noop;
  let reject: (error: Error) => void = noop;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let mockSeam: SponsoredCoinApi | null = null;

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/sponsored", () => ({
  getSponsoredCoinApi: jest.fn(() => Promise.resolve(mockSeam)),
}));

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/buildIntent", () => ({
  buildGenericTransactionIntent: jest.fn(
    (_family: string, _kind: string, account: { freshAddress: string }, transaction: never) => {
      const { recipient, amount } = transaction as {
        recipient: string;
        amount: { toFixed: () => string };
      };
      return Promise.resolve({
        type: "send",
        sender: account.freshAddress,
        recipient,
        amount: BigInt(amount.toFixed()),
        asset: { type: "trc20", assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" },
      });
    },
  ),
}));

jest.mock("LLM/features/Contacts/hooks/useContactsAddressValidationAdapter", () => ({
  useContactsAddressValidationAdapter: () => ({
    validateAddress: async ({ address }: { address: string }) => ({
      status: "valid",
      resolvedAddress: address,
      isDomain: false,
    }),
  }),
}));

jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const actual = jest.requireActual("@shared/ui-queued-bottom-sheet");
  const React = jest.requireActual<typeof import("react")>("react");
  const { QueuedBottomSheet } = actual;

  function MockQueuedBottomSheet({
    isRequestingToBeOpened,
    isForcingToBeOpened,
    onOpened,
    ...props
  }: import("@shared/ui-queued-bottom-sheet").QueuedBottomSheetProps) {
    const shouldOpen = !!(isRequestingToBeOpened || isForcingToBeOpened);
    React.useEffect(() => {
      if (shouldOpen) {
        onOpened?.();
      }
    }, [onOpened, shouldOpen]);
    return (
      <QueuedBottomSheet
        isRequestingToBeOpened={isRequestingToBeOpened}
        isForcingToBeOpened={isForcingToBeOpened}
        onOpened={onOpened}
        {...props}
      />
    );
  }

  return {
    ...actual,
    QueuedBottomSheet: MockQueuedBottomSheet,
  };
});

// Keeps the real sheet so that unmounting an open one calls onUserCancel, as in the app.
jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const actual = jest.requireActual("LLM/components/DeviceIntentExecutor");
  const React = jest.requireActual<typeof import("react")>("react");
  const { View } = jest.requireActual("react-native");
  const { BottomSheetHeader } = jest.requireActual("@ledgerhq/lumen-ui-rnative");
  const { QueuedBottomSheet } = jest.requireActual("@shared/ui-queued-bottom-sheet");

  function MockDeviceIntentExecutor(props: ExecutorProps) {
    const kind: ExecutorKind =
      typeof props.intent.input.transaction === "string" ? "rent" : "transfer";
    React.useEffect(() => {
      mockExecutors[kind] = props;
      return () => {
        delete mockExecutors[kind];
      };
    });
    return (
      <QueuedBottomSheet isRequestingToBeOpened={props.enabled} onClose={props.onUserCancel}>
        <View testID={`device-intent-executor-${kind}`}>
          <BottomSheetHeader />
        </View>
      </QueuedBottomSheet>
    );
  }

  return { ...actual, DeviceIntentExecutor: MockDeviceIntentExecutor };
});

jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn().mockResolvedValue(undefined),
  deactivateKeepAwake: jest.fn(),
  useKeepAwake: jest.fn(),
}));

function makeTronAccount(id: string, usdtBalance: number, trxBalance: number): Account {
  const base = genAccount(id, { currency: tronCurrency, subAccountsCount: 0, operationsSize: 0 });
  const usdt: TokenAccount = {
    type: "TokenAccount",
    id: `${base.id}|usdt`,
    parentId: base.id,
    token: {
      type: "TokenCurrency",
      id: "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
      contractAddress: USDT_CONTRACT,
      parentCurrencyId: "tron",
      tokenType: "trc20",
      name: "Tether USD",
      ticker: "USDT",
      units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
    },
    balance: new BigNumber(usdtBalance),
    spendableBalance: new BigNumber(usdtBalance),
    creationDate: new Date(0),
    operationsCount: 0,
    operations: [],
    pendingOperations: [],
    balanceHistoryCache: base.balanceHistoryCache,
    swapHistory: [],
  };
  const trx = new BigNumber(trxBalance);
  return { ...base, balance: trx, spendableBalance: trx, subAccounts: [usdt] };
}

function makeSeam(payer: Account): SponsoredCoinApi {
  let crafted = 0;
  return {
    feeOptionId: SPONSORED_FEE_OPTION_ID,
    providerName: "Tronify",
    providerTermsUrl: "https://tronify.example/terms",
    waivesErrorKeys: [],
    waivesWarningKeys: [],
    reservationDedupKey: jest.fn().mockReturnValue("1.5"),
    listFeeOptions: jest
      .fn()
      .mockResolvedValue([{ id: SPONSORED_FEE_OPTION_ID, feeAsset: USDT_FEE_ASSET }]),
    estimateSponsoredFeeQuote: jest.fn().mockResolvedValue({
      feeAsset: USDT_FEE_ASSET,
      value: USDT_RENT_PAYMENT.amount,
      originalValue: 30_000_000n,
      networkFees: { rentPayment: 0n, transfer: 0n },
      topUp: NO_TOP_UP,
    }),
    checkEligibility: jest.fn().mockResolvedValue("allowed"),
    // Like the Tron seam: only USDT TRC20 is paid to the provider.
    paysFeeIn: jest.fn(
      (asset: { type: string; assetReference?: string }) =>
        asset.type === "trc20" && asset.assetReference === USDT_CONTRACT,
    ),
    buildEnergyRentRequest: jest.fn().mockResolvedValue({
      payerAddress: payer.freshAddress,
      receiverAddress: payer.freshAddress,
      energy: 65_000n,
      durationSeconds: 3_600,
    }),
    craftEnergyRentTransaction: jest.fn(async (): Promise<EnergyRentOrder> => {
      crafted += 1;
      return {
        orderId: `order-${crafted}`,
        transaction: { raw: `0a0${crafted}`, paymentTxId: `txA-${crafted}` },
        payCoinCode: "USDT",
        payCoinAmt: "3.2",
        paymentExpiresAt: Date.now() + PAYMENT_VALIDITY_MS,
        delivery: RENT_TERMS,
      };
    }),
    classifyRentOrderError: jest.fn().mockReturnValue(null),
    submitEnergyRentPayment: jest.fn().mockResolvedValue(undefined),
    readRentDelivery: jest.fn().mockResolvedValue(RENT_PAID_ONLY),
    readRentSettlement: jest.fn().mockResolvedValue("open"),
    checkSponsoredTransfer: jest.fn().mockResolvedValue({ status: "ready", burn: 0n }),
    describeSentTransfer: jest.fn((signature: string) => ({
      txId: `${signature}-hash`,
      rawDataHex: "0a02",
      expiresAt: Date.now() + PAYMENT_VALIDITY_MS,
    })),
    readSentTransfer: jest.fn().mockResolvedValue("unknown"),
    isEnergyDelivered: jest.fn().mockResolvedValue(false),
    getEnergyRentSignaturePayload: jest.fn((transaction: unknown) => {
      const { raw, paymentTxId } = transaction as { raw: string; paymentTxId: string };
      return { toSign: raw, paymentTxId };
    }),
    buildSignedEnergyRentTransaction: jest.fn((transaction: unknown, signature: string) => ({
      transaction,
      signature,
    })),
    rentPayment: jest.fn().mockReturnValue(USDT_RENT_PAYMENT),
  };
}

/** Lists Tronify in TRX too, quoting and paying each option in its own asset. */
function listTrxOption(seam: SponsoredCoinApi): void {
  jest.mocked(seam.listFeeOptions).mockResolvedValue([
    { id: SPONSORED_FEE_OPTION_ID, feeAsset: USDT_FEE_ASSET },
    { id: TRX_FEE_OPTION_ID, feeAsset: TRX_FEE_ASSET },
  ]);
  jest.mocked(seam.estimateSponsoredFeeQuote).mockImplementation(async (_intent, feeOptionId) =>
    feeOptionId === TRX_FEE_OPTION_ID
      ? {
          feeAsset: TRX_FEE_ASSET,
          value: TRX_RENT_PAYMENT.amount,
          originalValue: 30_000_000n,
          networkFees: { rentPayment: 268_000n, transfer: 132_000n },
          topUp: NO_TOP_UP,
        }
      : {
          feeAsset: USDT_FEE_ASSET,
          value: USDT_RENT_PAYMENT.amount,
          originalValue: 30_000_000n,
          networkFees: { rentPayment: 0n, transfer: 0n },
          topUp: NO_TOP_UP,
        },
  );
  jest
    .mocked(seam.rentPayment)
    .mockImplementation((_order, feeOptionId) =>
      feeOptionId === TRX_FEE_OPTION_ID ? TRX_RENT_PAYMENT : USDT_RENT_PAYMENT,
    );
}

function signedOperation(account: Account, signature: string): SignedOperation {
  const operation: Operation = {
    id: `${account.id}-${signature}`,
    hash: `${signature}-hash`,
    type: "OUT",
    value: new BigNumber(0),
    fee: new BigNumber(0),
    senders: [account.freshAddress],
    recipients: [RECIPIENT],
    blockHash: null,
    blockHeight: null,
    accountId: account.id,
    date: new Date(),
    extra: {},
  };
  return { operation, signature };
}

function executor(kind: ExecutorKind): ExecutorProps {
  const props = mockExecutors[kind];
  if (!props) throw new Error(`No ${kind} executor was rendered`);
  return props;
}

async function flushTimers(ms = 600): Promise<void> {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

const sponsoredEvents = () =>
  jest
    .mocked(track)
    .mock.calls.filter(([event]) => event.startsWith("gas_sponsorship_"))
    .map(([event, properties]) => ({ event, properties }));

describe("Sponsored send flow integration tests", () => {
  let account: Account;
  let seam: SponsoredCoinApi;

  beforeEach(() => {
    jest.mocked(track).mockClear();
  });

  afterEach(() => {
    resetRentsForTests();
  });

  beforeAll(() => {
    setEnv("MOCK", "1");
  });

  afterAll(() => {
    setEnv("MOCK", "");
  });

  function SendPage({ sent, parent }: Readonly<{ sent: AccountLike; parent: Account }>) {
    return (
      <HostStack.Navigator screenOptions={{ headerShown: false }}>
        <HostStack.Screen name="SendHost">
          {() => (
            <SendFlowOrchestrator
              initParams={{
                account: sent,
                parentAccount: sent === parent ? undefined : parent,
                recipient: RECIPIENT,
                skipRecipientStep: true,
              }}
              onClose={() => {}}
              stepRegistry={stepRegistry}
              flowConfig={SEND_FLOW_CONFIG}
            />
          )}
        </HostStack.Screen>
      </HostStack.Navigator>
    );
  }

  function renderSponsoredSend(
    usdtBalance: number,
    {
      beforeRender,
      sendNative = false,
      trxBalance = 100_000_000,
    }: Readonly<{
      beforeRender?: (account: Account) => void;
      sendNative?: boolean;
      trxBalance?: number;
    }> = {},
  ) {
    account = makeTronAccount(`sponsored-sender-${usdtBalance}`, usdtBalance, trxBalance);
    seam = makeSeam(account);
    mockSeam = seam;
    beforeRender?.(account);
    const [usdt] = account.subAccounts as TokenAccount[];
    const sent = sendNative ? account : usdt;

    const withAccount = (state: State): State => ({
      ...state,
      accounts: { ...state.accounts, active: [account] },
    });

    return renderWithReactQuery(
      <>
        <SendPage sent={sent} parent={account} />
        <GlobalTooltipBottomSheet />
      </>,
      {
        overrideInitialState: withFlagOverrides({ gasSponsorship: { enabled: true } }, withAccount),
      },
    );
  }

  async function pickSponsoredFee(
    user: ReturnType<typeof renderSponsoredSend>["user"],
    feeOptionId = SPONSORED_FEE_OPTION_ID,
  ) {
    await user.press(await screen.findByTestId("send-fee-payment-entry"));
    await user.press(screen.getByTestId(`send-fee-payment-option-${feeOptionId}`));
    await user.press(screen.getByTestId("send-fee-payment-confirm"));
    await flushTimers();
  }

  async function reviewHalfTheBalance(
    user: ReturnType<typeof renderSponsoredSend>["user"],
    { sponsored = true, feeOptionId = SPONSORED_FEE_OPTION_ID } = {},
  ) {
    await user.press(await screen.findByText("50%"));
    await flushTimers();
    if (sponsored) await pickSponsoredFee(user, feeOptionId);
    await user.press(screen.getByText("Review"));
    await flushTimers();
  }

  async function signRent(): Promise<void> {
    await screen.findByTestId("device-intent-executor-rent");
    await act(async () => {
      executor("rent").onIntentJobStateChanged({
        type: "signed",
        signedOperation: signedOperation(account, "rent-signature"),
      });
    });
  }

  async function deliverEnergy(): Promise<void> {
    jest.mocked(seam.readRentDelivery).mockResolvedValue(RENT_DELIVERED);
    await flushTimers(RENT_POLL_INTERVAL_MS);
  }

  it("should rent energy, wait for delivery and send when the sponsored fee is picked", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user);
    await screen.findByTestId("device-intent-executor-rent");
    expect(executor("rent").intentComponentExtraProps).toEqual({
      providerName: "Tronify",
      deviceName: "",
      termsUrl: "https://tronify.example/terms",
    });
    await signRent();

    expect(await screen.findByTestId("send-sponsored-polling")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(seam.buildSignedEnergyRentTransaction).toHaveBeenCalledWith(
      expect.anything(),
      "rent-signature",
    );
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: "order-1" }),
    );

    await deliverEnergy();
    await screen.findByTestId("device-intent-executor-transfer");
    expect(executor("transfer").intentComponentExtraProps).toEqual({
      sponsoredTransfer: true,
      deviceName: "",
    });
    await act(async () => {
      executor("transfer").onIntentJobStateChanged({
        type: "signed",
        signedOperation: signedOperation(account, "transfer-signature"),
      });
    });
    // useBroadcast waits at least 3s before resolving.
    await flushTimers(3_000);

    expect(await screen.findByTestId("send-confirmation-success")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);

    const delivered = expect.objectContaining({ order_status: "delivered" });
    expect(sponsoredEvents()).toEqual([
      {
        event: "gas_sponsorship_order_created",
        properties: expect.objectContaining({
          provider: SPONSORED_FEE_OPTION_ID,
          fee_option: SPONSORED_FEE_OPTION_ID,
          fee_option_origin: "user",
          order_status: "created",
          energy_ordered: 65_000,
          fee_amount: 3.2,
          fee_currency: "USDT",
          flow_session_id: expect.any(String),
        }),
      },
      { event: "gas_sponsorship_energy_delivered", properties: delivered },
      { event: "gas_sponsorship_send_success", properties: delivered },
    ]);
  });

  it("should return to the amount and craft a new order when the rent sheet is closed before signing", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user);
    const rentSheet = await screen.findByTestId("device-intent-executor-rent");
    await user.press(within(rentSheet).getByLabelText("Close"));
    await flushTimers();

    expect(screen.queryByTestId("device-intent-executor-rent")).not.toBeOnTheScreen();
    expect(screen.getByText("Review")).toBeOnTheScreen();
    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();

    await user.press(screen.getByText("Review"));
    await flushTimers();

    expect(await screen.findByTestId("device-intent-executor-rent")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(2);
  });

  it("should keep the paid rent on the fee row and resume the transfer once the option is withdrawn", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user);
    // Once the rented energy covers the transfer, the live options drop the sponsored fee.
    jest.mocked(seam.listFeeOptions).mockResolvedValue([]);
    const listedBeforeDelivery = jest.mocked(seam.listFeeOptions).mock.calls.length;
    await signRent();
    await deliverEnergy();
    const transferSheet = await screen.findByTestId("device-intent-executor-transfer");
    await user.press(within(transferSheet).getByLabelText("Close"));
    await flushTimers();

    expect(jest.mocked(seam.listFeeOptions).mock.calls.length).toBeGreaterThan(
      listedBeforeDelivery,
    );
    expect(screen.getByTestId("send-sponsored-fee-value")).toHaveTextContent(/^3\.2\sUSDT$/);
    expect(screen.getByTestId("send-fee-payment-entry")).toBeDisabled();

    await user.press(screen.getByText("Review"));
    await flushTimers();

    expect(await screen.findByTestId("device-intent-executor-transfer")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
  });

  it("should look for the same order again, without paying, when its energy didn't arrive", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user);
    await signRent();
    await screen.findByTestId("send-sponsored-polling");
    jest.setSystemTime(Date.now() + RENT_DELIVERY_TIMEOUT_MS);
    await flushTimers(RENT_POLL_INTERVAL_MS);

    expect(await screen.findByTestId("send-sponsored-failure")).toBeOnTheScreen();
    expect(
      screen.getByText(/We couldn't confirm that the energy arrived.*\(txA-1\)\. Refunds follow/),
    ).toBeOnTheScreen();
    await user.press(screen.getByText("Check again"));
    await flushTimers();
    expect(await screen.findByTestId("send-sponsored-polling")).toBeOnTheScreen();

    await deliverEnergy();

    expect(await screen.findByTestId("device-intent-executor-transfer")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    expect(sponsoredEvents()).toEqual([
      {
        event: "gas_sponsorship_order_created",
        properties: expect.objectContaining({ order_status: "created" }),
      },
      {
        event: "gas_sponsorship_send_failed",
        properties: expect.objectContaining({
          order_status: "submitted",
          failure_kind: "DELIVERY_FAILED",
        }),
      },
      {
        event: "gas_sponsorship_energy_delivered",
        properties: expect.objectContaining({ order_status: "delivered" }),
      },
    ]);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "retry", failure_kind: "DELIVERY_FAILED" }),
    );
  });

  it("should go back to the amount to start again when the payment failed on-chain", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user);
    jest.mocked(seam.readRentDelivery).mockResolvedValue(RENT_PAYMENT_FAILED);
    await signRent();
    await flushTimers(RENT_POLL_INTERVAL_MS);

    expect(
      await screen.findByText(/Your payment to Tronify didn't go through \(txA-1\)/),
    ).toBeOnTheScreen();
    await user.press(screen.getByText("Start again"));
    await flushTimers();

    expect(screen.queryByTestId("send-sponsored-failure")).not.toBeOnTheScreen();
    expect(screen.queryByTestId("device-intent-executor-rent")).not.toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);

    await user.press(screen.getByText("Review"));
    await flushTimers();

    expect(await screen.findByTestId("device-intent-executor-rent")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(2);
  });

  it("should start again from the amount, with the reserved USDT released, once the order was refunded", async () => {
    const { user, store } = renderSponsoredSend(100 * ONE_USDT);
    const reserved = () => {
      const sender = store.getState().accounts.active.find(({ id }) => id === account.id);
      return sender?.subAccounts?.[0].pendingOperations.length;
    };

    await reviewHalfTheBalance(user);
    await signRent();
    expect(reserved()).toBe(1);
    jest.mocked(seam.readRentSettlement).mockResolvedValue("refunded");
    jest.setSystemTime(Date.now() + RENT_DELIVERY_TIMEOUT_MS);
    await flushTimers(RENT_POLL_INTERVAL_MS);

    expect(
      await screen.findByText(
        "Tronify closed your energy rental order (txA-1) without delivering all of its energy. You can start again.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Check again")).not.toBeOnTheScreen();
    expect(reserved()).toBe(0);
    await user.press(screen.getByText("Start again"));
    await flushTimers();
    await user.press(screen.getByText("Review"));
    await flushTimers();

    expect(await screen.findByTestId("device-intent-executor-rent")).toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(2);
  });

  it("should explain a transfer withheld from the device, and check it again", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user);
    await signRent();
    await deliverEnergy();
    await screen.findByTestId("device-intent-executor-transfer");
    await act(async () => {
      executor("transfer").onIntentJobError(new SponsoredTransferBlockedError("trx"));
    });
    await flushTimers();

    expect(
      await screen.findByText(
        /Your transfer wasn't sent because you don't have enough TRX for its network fee/,
      ),
    ).toBeOnTheScreen();
    await user.press(screen.getByText("Check again"));
    await flushTimers(RENT_POLL_INTERVAL_MS);

    expect(await screen.findByTestId("device-intent-executor-transfer")).toBeOnTheScreen();
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  });

  it("should show the new price of an order above the approved fee, and order at it once accepted", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);
    const tooDear = new Error("ceiling");
    jest.mocked(seam.craftEnergyRentTransaction).mockRejectedValueOnce(tooDear);
    jest.mocked(seam.classifyRentOrderError).mockImplementation(error =>
      error === tooDear
        ? {
            reason: "priceAboveApproved",
            offered: { ...USDT_RENT_PAYMENT, amount: 3_500_000n },
          }
        : null,
    );

    await reviewHalfTheBalance(user);
    await flushTimers();

    expect(await screen.findByTestId("send-sponsored-failure")).toBeOnTheScreen();
    expect(screen.getByText(/The energy rental price went up to 3\.5\sUSDT/)).toBeOnTheScreen();
    await user.press(screen.getByText("Accept new price"));
    await flushTimers();

    expect(await screen.findByTestId("device-intent-executor-rent")).toBeOnTheScreen();
    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(
      expect.anything(),
      3_500_000n,
      SPONSORED_FEE_OPTION_ID,
      NO_TOP_UP.total,
    );
  });

  it("should hold back the Tronify offer while a paid rent is arriving, then re-estimate the fee once it lands", async () => {
    const recordRentPaidByEarlierSend = (payer: Account) => {
      holdRent({ mainAccountId: payer.id, rent: RENT, energyNeeded: 65_000n, transfer: null });
      markRentSubmitted(RENT.paymentTxId);
    };
    const { user } = renderSponsoredSend(100 * ONE_USDT, {
      beforeRender: recordRentPaidByEarlierSend,
    });

    await user.press(await screen.findByText("50%"));
    await flushTimers();

    expect(await screen.findByTestId("send-sponsored-rent-arriving")).toHaveTextContent(
      "Your energy rental is still on its way. Network fees will update once it arrives.",
    );
    expect(seam.readRentDelivery).toHaveBeenCalled();
    expect(screen.queryByTestId("send-sponsored-fee-nudge")).not.toBeOnTheScreen();
    expect(screen.queryByTestId("send-fee-payment-entry")).not.toBeOnTheScreen();

    const prepareTransaction = jest.spyOn(await getAccountBridge(account), "prepareTransaction");
    jest.mocked(seam.readRentDelivery).mockResolvedValue(RENT_DELIVERED);
    jest.mocked(seam.readRentSettlement).mockResolvedValue("settled");
    await flushTimers(RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(await screen.findByTestId("send-fee-payment-entry")).toBeOnTheScreen();
    expect(screen.queryByTestId("send-sponsored-rent-arriving")).not.toBeOnTheScreen();
    expect(prepareTransaction).toHaveBeenCalled();
    prepareTransaction.mockRestore();
  });

  it("should send with the standard fee while the sponsored fee isn't picked", async () => {
    const { user } = renderSponsoredSend(100 * ONE_USDT);

    await reviewHalfTheBalance(user, { sponsored: false });

    expect(await screen.findByTestId("device-intent-executor-transfer")).toBeOnTheScreen();
    expect(executor("transfer").intentComponentExtraProps).toEqual({
      sponsoredTransfer: false,
      deviceName: "",
    });
    expect(screen.queryByTestId("device-intent-executor-rent")).not.toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
  });

  it("should hold Review and say why once the amount is raised above what USDT can cover next to the rent", async () => {
    const { user } = renderSponsoredSend(5 * ONE_USDT);

    await user.press(await screen.findByText("25%"));
    await flushTimers();
    await pickSponsoredFee(user);
    expect(screen.queryByTestId("send-sponsored-fee-error")).not.toBeOnTheScreen();

    await user.press(screen.getByText("50%"));
    await flushTimers();

    expect(screen.getByTestId("send-sponsored-fee-error")).toBeOnTheScreen();
    expect(screen.getByText("Review")).toBeDisabled();
    await user.press(screen.getByText("Review"));
    await flushTimers();
    expect(screen.queryByTestId("device-intent-executor-rent")).not.toBeOnTheScreen();
    expect(screen.queryByTestId("device-intent-executor-transfer")).not.toBeOnTheScreen();
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
  });

  it("should not let the sponsored fee be picked, and say why, when USDT can't cover the amount and the rent", async () => {
    const { user } = renderSponsoredSend(5 * ONE_USDT);

    await user.press(await screen.findByText("50%"));
    await flushTimers();
    await user.press(await screen.findByTestId("send-fee-payment-entry"));

    expect(screen.getByTestId("send-fee-payment-option-tronify")).toBeDisabled();
    expect(screen.getByTestId("send-fee-payment-option-tronify-note")).toHaveTextContent(
      "You don't have enough USDT to cover the amount and the Tronify energy rental fee.",
    );
    expect(screen.getByTestId("send-fee-payment-option-standard")).toBeEnabled();
  });

  describe("Tronify eligibility", () => {
    const pendingSpinner = "send-fee-payment-pending-spinner";

    it("should show a spinner on the network fees and keep the fee payment sheet shut while the check is pending", async () => {
      const check = deferred();
      const { user } = renderSponsoredSend(100 * ONE_USDT, {
        beforeRender: () =>
          jest
            .mocked(seam.checkEligibility)
            .mockImplementation(() => check.promise.then(() => "allowed")),
      });

      await user.press(await screen.findByText("50%"));
      await flushTimers();

      expect(screen.getByTestId(pendingSpinner)).toBeOnTheScreen();
      expect(screen.getByTestId("send-fee-payment-entry")).toBeDisabled();
      expect(screen.queryByTestId("send-sponsored-fee-nudge")).not.toBeOnTheScreen();
      expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalled();

      await act(async () => {
        check.resolve();
      });
      await flushTimers();

      expect(screen.queryByTestId(pendingSpinner)).not.toBeOnTheScreen();
      expect(screen.getByTestId("send-fee-payment-entry")).toBeEnabled();
    });

    it.each<[string, () => ReturnType<SponsoredCoinApi["checkEligibility"]>]>([
      ["blocked", () => Promise.resolve("blocked")],
      ["failed", () => Promise.reject(new Error("timeout"))],
    ])(
      "should offer no Tronify and leave the network fees static when the check is %s",
      async (_name, verdict) => {
        const { user } = renderSponsoredSend(100 * ONE_USDT, {
          beforeRender: () => jest.mocked(seam.checkEligibility).mockImplementation(verdict),
        });

        await user.press(await screen.findByText("50%"));
        await flushTimers();

        expect(seam.checkEligibility).toHaveBeenCalled();
        expect(screen.getByTestId("send-network-fees-value")).toBeOnTheScreen();
        expect(screen.queryByTestId(pendingSpinner)).not.toBeOnTheScreen();
        expect(screen.queryByTestId("send-fee-payment-entry")).not.toBeOnTheScreen();
        expect(screen.queryByTestId("send-sponsored-fee-nudge")).not.toBeOnTheScreen();
        expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalled();
      },
    );

    it("should ask the provider about a USDT send, and about no other asset", async () => {
      const usdtSend = renderSponsoredSend(100 * ONE_USDT);
      await usdtSend.user.press(await screen.findByText("50%"));
      await flushTimers();
      expect(seam.checkEligibility).toHaveBeenCalledTimes(1);
      usdtSend.unmount();

      const { user } = renderSponsoredSend(100 * ONE_USDT, { sendNative: true });
      await user.press(await screen.findByText("50%"));
      await flushTimers();

      expect(seam.paysFeeIn).toHaveBeenCalledWith({ type: "native" });
      expect(seam.checkEligibility).not.toHaveBeenCalled();
      expect(screen.getByTestId("send-network-fees-value")).toBeOnTheScreen();
      expect(screen.queryByTestId(pendingSpinner)).not.toBeOnTheScreen();
      expect(screen.queryByTestId("send-fee-payment-entry")).not.toBeOnTheScreen();
      expect(screen.queryByTestId("send-sponsored-fee-nudge")).not.toBeOnTheScreen();
      expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalled();
    });

    it("should offer Tronify, claiming no saving without a rate, when the user is allowed", async () => {
      const { user } = renderSponsoredSend(100 * ONE_USDT);

      await user.press(await screen.findByText("50%"));
      await flushTimers();

      expect(await screen.findByTestId("send-fee-payment-entry")).toBeEnabled();
      expect(screen.queryByTestId("send-sponsored-fee-nudge")).not.toBeOnTheScreen();
      expect(screen.queryByTestId(pendingSpinner)).not.toBeOnTheScreen();
    });
  });

  describe("with the TRX option listed", () => {
    const renderWithTrxOption = () =>
      renderSponsoredSend(100 * ONE_USDT, { beforeRender: () => listTrxOption(seam) });

    it("should offer both Tronify options next to Regular, each paid in its own currency", async () => {
      const { user } = renderWithTrxOption();

      await user.press(await screen.findByText("50%"));
      await flushTimers();
      await user.press(await screen.findByTestId("send-fee-payment-entry"));

      const rows = screen.getAllByTestId(/^send-fee-payment-option-[a-z]+(-trx)?$/);
      expect(rows.map(row => row.props.testID)).toEqual([
        "send-fee-payment-option-tronify",
        "send-fee-payment-option-tronify-trx",
        "send-fee-payment-option-standard",
      ]);
      expect(
        within(screen.getByTestId("send-fee-payment-option-tronify")).getByText("Pay in USDT"),
      ).toBeOnTheScreen();
      expect(
        within(screen.getByTestId("send-fee-payment-option-tronify-trx")).getByText("Pay in TRX"),
      ).toBeOnTheScreen();
      // The rent, plus the TRX that the rent payment and the transfer still burn.
      expect(
        within(screen.getByTestId("send-fee-payment-option-tronify-trx-fee")).getByText(
          /^2\.4\sTRX$/,
        ),
      ).toBeOnTheScreen();
    });

    it("should send the most USDT next to its rent from an account with no TRX", async () => {
      const { user } = renderSponsoredSend(100 * ONE_USDT, {
        beforeRender: () => listTrxOption(seam),
        trxBalance: 0,
      });

      await user.press(await screen.findByText("Max"));
      await flushTimers();
      await user.press(await screen.findByTestId("send-fee-payment-entry"));
      expect(screen.getByTestId("send-fee-payment-option-tronify-trx")).toBeDisabled();
      expect(screen.getByTestId("send-fee-payment-option-tronify-trx-note")).toHaveTextContent(
        "You don't have enough TRX to pay the network fees with Tronify.",
      );
      await user.press(screen.getByTestId("send-fee-payment-option-tronify"));
      await user.press(screen.getByTestId("send-fee-payment-confirm"));
      await flushTimers();
      await user.press(screen.getByText("Review"));
      await flushTimers();

      expect(await screen.findByTestId("device-intent-executor-rent")).toBeOnTheScreen();
      const balanceLessRentAndItsMargin = 96_768_000n;
      expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(
        expect.objectContaining({ amount: balanceLessRentAndItsMargin }),
        USDT_RENT_PAYMENT.amount,
        SPONSORED_FEE_OPTION_ID,
        NO_TOP_UP.total,
      );
    });

    it("should rent with the TRX option and report it on every funnel event", async () => {
      const { user, store } = renderWithTrxOption();
      const pendingSun = () => {
        const sender = store.getState().accounts.active.find(({ id }) => id === account.id);
        return getPendingNativeSpent(sender?.pendingOperations ?? []).toNumber();
      };

      await reviewHalfTheBalance(user, { feeOptionId: TRX_FEE_OPTION_ID });
      expect(pendingSun()).toBe(0);
      await signRent();
      const rentAndItsNetworkFee = 2_268_000;
      expect(pendingSun()).toBe(rentAndItsNetworkFee);

      const transferBurn = 132_000;
      jest
        .mocked(seam.checkSponsoredTransfer)
        .mockResolvedValue({ status: "ready", burn: BigInt(transferBurn) });
      await deliverEnergy();
      await screen.findByTestId("device-intent-executor-transfer");
      const transfer = signedOperation(account, "transfer-signature");
      await act(async () => {
        executor("transfer").onIntentJobStateChanged({
          type: "signed",
          signedOperation: {
            ...transfer,
            operation: { ...transfer.operation, type: "FEES", transactionRaw: SPONSORED_TRANSFER },
          },
        });
      });
      // useBroadcast waits at least 3s before resolving.
      await flushTimers(3_000);

      expect(await screen.findByTestId("send-confirmation-success")).toBeOnTheScreen();
      expect(pendingSun()).toBe(rentAndItsNetworkFee + transferBurn);
      expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(
        expect.anything(),
        TRX_RENT_PAYMENT.amount,
        TRX_FEE_OPTION_ID,
        NO_TOP_UP.total,
      );
      expect(seam.craftEnergyRentTransaction).toHaveBeenCalledWith(
        expect.anything(),
        TRX_FEE_OPTION_ID,
      );
      expect(seam.rentPayment).toHaveBeenCalledWith(expect.anything(), TRX_FEE_OPTION_ID);

      const onTrx = expect.objectContaining({
        provider: SPONSORED_FEE_OPTION_ID,
        fee_option: TRX_FEE_OPTION_ID,
        fee_option_origin: "user",
      });
      expect(sponsoredEvents()).toEqual([
        {
          event: "gas_sponsorship_order_created",
          properties: expect.objectContaining({
            fee_option: TRX_FEE_OPTION_ID,
            fee_amount: 2,
            fee_currency: "TRX",
          }),
        },
        { event: "gas_sponsorship_energy_delivered", properties: onTrx },
        { event: "gas_sponsorship_send_success", properties: onTrx },
      ]);
    });

    it("should keep the bound total, burned TRX included, on the fee row once the energy is paid", async () => {
      const { user } = renderWithTrxOption();

      await reviewHalfTheBalance(user, { feeOptionId: TRX_FEE_OPTION_ID });
      await signRent();
      await deliverEnergy();
      const transferSheet = await screen.findByTestId("device-intent-executor-transfer");
      await user.press(within(transferSheet).getByLabelText("Close"));
      await flushTimers();

      expect(screen.getByTestId("send-fee-payment-entry")).toBeDisabled();
      expect(screen.getByTestId("send-sponsored-fee-value")).toHaveTextContent(/^2\.4\sTRX$/);
    });

    it("should show TRX amounts when a rent paid in TRX fails", async () => {
      const { user } = renderWithTrxOption();
      jest.mocked(seam.craftEnergyRentTransaction).mockRejectedValue(new Error("refused"));
      jest
        .mocked(seam.classifyRentOrderError)
        .mockReturnValueOnce({
          reason: "priceAboveApproved",
          offered: { asset: TRX_FEE_ASSET, amount: 2_500_000n },
        })
        .mockReturnValue({ reason: "insufficientBalance" });

      await reviewHalfTheBalance(user, { feeOptionId: TRX_FEE_OPTION_ID });
      await flushTimers();

      const failure = await screen.findByTestId("send-sponsored-failure");
      expect(failure).toHaveTextContent(/The energy rental price went up to 2\.5\sTRX/);
      expect(failure).not.toHaveTextContent(/USDT/);

      await user.press(screen.getByText("Accept new price"));
      await flushTimers();

      expect(await screen.findByTestId("send-sponsored-failure")).toHaveTextContent(
        /You don't have enough TRX to pay the network fees with Tronify\./,
      );
    });
  });

  describe("the fee picker", () => {
    const rowIds = () =>
      screen
        .getAllByTestId(/^send-fee-payment-option-(tronify|tronify-trx|standard)$/)
        .map(row => row.props.testID.replace("send-fee-payment-option-", ""));

    async function renderAmount(
      prepare: () => void = () => listTrxOption(seam),
      options: Readonly<{ usdtBalance?: number; trxBalance?: number }> = {},
    ) {
      const rendered = renderSponsoredSend(options.usdtBalance ?? 100 * ONE_USDT, {
        beforeRender: prepare,
        trxBalance: options.trxBalance,
      });
      await act(async () => {
        rendered.store.dispatch(
          startCountervaluesSync({
            savedState: DOLLAR_RATES,
            settings: countervaluesTestUserSettings,
          }),
        );
      });
      await rendered.user.press(await screen.findByText("50%"));
      await flushTimers();
      return rendered.user;
    }

    type User = Awaited<ReturnType<typeof renderAmount>>;

    const openPicker = async (user: User) =>
      user.press(await screen.findByTestId("send-fee-payment-entry"));

    async function mockStatus(
      overrides: Readonly<{ estimatedFees?: BigNumber; errors?: Record<string, Error> }>,
    ) {
      const bridge = await getAccountBridge(makeTronAccount("bridge", 0, 0));
      const getStatus = bridge.getTransactionStatus;
      jest
        .spyOn(bridge, "getTransactionStatus")
        .mockImplementation(async (sender, transaction) => ({
          ...(await getStatus(sender, transaction)),
          ...overrides,
        }));
    }

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it("should compare the three options, striking the Regular fee on the cheaper ones", async () => {
      await openPicker(await renderAmount());

      expect(screen.getByText("Select fees payment")).toBeOnTheScreen();
      expect(
        screen.getByText(
          /Tronify is a third-party energy provider that helps you save on transaction fees\./,
        ),
      ).toBeOnTheScreen();
      expect(rowIds()).toEqual(["tronify", "tronify-trx", "standard"]);
      expect(screen.getByTestId("send-fee-payment-option-tronify-fee")).toHaveTextContent(
        /^\$30\.00\$3\.203\.2\sUSDT$/,
      );
      expect(screen.getByTestId("send-fee-payment-option-tronify-trx-fee")).toHaveTextContent(
        /^\$30\.00\$2\.402\.4\sTRX$/,
      );
      expect(screen.getByTestId("send-fee-payment-option-standard-fee")).toHaveTextContent(
        /^\$30\.0030\sTRX$/,
      );
    });

    it.each([
      [TRX_FEE_OPTION_ID, ["tronify", "standard"]],
      [SPONSORED_FEE_OPTION_ID, ["tronify-trx", "standard"]],
    ])("should hide only %s when its quote fails", async (failing, expectedRows) => {
      const user = await renderAmount(() => {
        listTrxOption(seam);
        const quoteOf = jest.mocked(seam.estimateSponsoredFeeQuote).getMockImplementation()!;
        jest
          .mocked(seam.estimateSponsoredFeeQuote)
          .mockImplementation((intent, id, ...rest) =>
            id === failing ? Promise.reject(new Error("no price")) : quoteOf(intent, id, ...rest),
          );
      });
      await openPicker(user);

      expect(rowIds()).toEqual(expectedRows);
    });

    it("should offer no picker when the account's own resources cover the send", async () => {
      await renderAmount(() => jest.mocked(seam.listFeeOptions).mockResolvedValue([]));

      expect(seam.listFeeOptions).toHaveBeenCalled();
      expect(screen.queryByTestId("send-fee-payment-entry")).not.toBeOnTheScreen();
      expect(screen.getByTestId("send-network-fees-value")).toBeOnTheScreen();
    });

    it("should nudge on Regular, then show each picked option's fee and what it saved", async () => {
      await mockStatus({ estimatedFees: new BigNumber(30_000_000) });
      const user = await renderAmount();
      expect(screen.getByTestId("send-sponsored-fee-nudge")).toHaveTextContent(
        "You could save $27.60 with Tronify",
      );

      await pickSponsoredFee(user, TRX_FEE_OPTION_ID);
      expect(screen.getByTestId("send-fee-payment-entry")).toHaveTextContent(
        /^\$27\.60 saved with Tronify\$30\.00\$2\.402\.4\sTRX$/,
      );

      await pickSponsoredFee(user, SPONSORED_FEE_OPTION_ID);
      expect(screen.getByTestId("send-fee-payment-entry")).toHaveTextContent(
        /^\$26\.80 saved with Tronify\$30\.00\$3\.203\.2\sUSDT$/,
      );
    });

    it("should open without a savings badge when Tronify is dearer than Regular", async () => {
      await mockStatus({ estimatedFees: new BigNumber(1_000_000) });
      const user = await renderAmount(() =>
        jest.mocked(seam.estimateSponsoredFeeQuote).mockResolvedValue({
          feeAsset: USDT_FEE_ASSET,
          value: USDT_RENT_PAYMENT.amount,
          originalValue: 1_000_000n,
          networkFees: { rentPayment: 0n, transfer: 0n },
          topUp: NO_TOP_UP,
        }),
      );
      expect(screen.queryByTestId("send-sponsored-fee-nudge")).not.toBeOnTheScreen();

      await pickSponsoredFee(user);

      expect(screen.getByTestId("send-fee-payment-entry")).toHaveTextContent(/^\$3\.203\.2\sUSDT$/);
    });

    it("should not confirm Tronify TRX, and say why, when the account can't pay its TRX", async () => {
      const user = await renderAmount(undefined, { trxBalance: 1_000_000 });
      await openPicker(user);

      const trxRow = screen.getByTestId("send-fee-payment-option-tronify-trx");
      expect(trxRow).toBeDisabled();
      expect(screen.getByTestId("send-fee-payment-option-tronify-trx-note")).toHaveTextContent(
        "You don't have enough TRX to pay the network fees with Tronify.",
      );
      await user.press(trxRow);

      expect(trxRow).not.toBeSelected();
      expect(screen.getByTestId("send-fee-payment-option-standard")).toBeSelected();
    });

    it("should keep Regular selectable without enough TRX, but block Review and say why", async () => {
      await mockStatus({
        estimatedFees: new BigNumber(30_000_000),
        errors: {
          gasLimit: new NotEnoughGas(undefined, { fees: "30", ticker: "TRX", cryptoName: "Tron" }),
        },
      });
      const user = await renderAmount(() => {
        listTrxOption(seam);
        seam = { ...seam, waivesErrorKeys: ["gasLimit"] };
        mockSeam = seam;
      });
      await pickSponsoredFee(user);
      expect(screen.getByText("Review")).toBeEnabled();

      await openPicker(user);
      await user.press(screen.getByTestId("send-fee-payment-option-standard"));
      await user.press(screen.getByTestId("send-fee-payment-confirm"));
      await flushTimers();

      expect(screen.getByText(/You need 30 TRX in your account/)).toBeOnTheScreen();
      expect(screen.getByText("Review")).toBeDisabled();
    });

    it("should explain the resources the selected option uses", async () => {
      const user = await renderAmount(() => {
        listTrxOption(seam);
        const quoteOf = jest.mocked(seam.estimateSponsoredFeeQuote).getMockImplementation()!;
        jest.mocked(seam.estimateSponsoredFeeQuote).mockImplementation(async (...args) => ({
          ...(await quoteOf(...args)),
          resources: { energyFromAccount: "0", bandwidthFromAccount: "1200" },
        }));
      });
      await openPicker(user);
      await user.press(screen.getByTestId("send-fee-payment-option-tronify-trx"));

      expect(screen.getByTestId("send-fee-payment-resource-bandwidth")).toHaveTextContent(/1,200$/);
      expect(screen.getByTestId("send-fee-payment-resource-energy")).toHaveTextContent(/[^\d,]0$/);
      expect(
        screen.getByTestId("send-fee-payment-option-tronify-trx").props.accessibilityHint,
      ).toMatch(/^Bandwidth: .+ Energy: /);

      await user.press(screen.getByTestId("send-fee-payment-resource-bandwidth-info"));
      expect(
        screen.getByText(
          "Bandwidth covers the data size of a transaction on TRON. This is the part of your own Bandwidth used for this transaction, before the rest is covered by the selected option.",
        ),
      ).toBeOnTheScreen();
      await user.press(screen.getByTestId("send-fee-payment-resource-energy-info"));
      expect(
        screen.getByText(
          "Energy powers smart contract execution on TRON, like a USDT transfer. This is the part of your own Energy used for this transaction, before the rest is covered by the selected option.",
        ),
      ).toBeOnTheScreen();
      expect(screen.getByTestId("send-fee-payment-option-tronify-trx")).toBeSelected();
    });

    it("should open the Tronify help article from Learn more", async () => {
      const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
      const user = await renderAmount();
      await openPicker(user);

      await user.press(screen.getByTestId("send-fee-payment-learn-more"));

      expect(openURL).toHaveBeenCalledWith("https://support.ledger.com/article/Tronify");
    });
  });
});
