import { act, renderHook } from "@testing-library/react-native";
import BigNumber from "bignumber.js";
import { track } from "@shared/analytics";
import {
  SponsoredAmountShortfallError,
  SponsoredTransferFailedError,
} from "@ledgerhq/live-common/flows/send/sponsored/errors";
import { IDLE_SPONSORED_STATE } from "@ledgerhq/live-common/flows/send/sponsored/fixtures/state";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_PHASE,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import { useSponsoredFailureViewModel } from "../useSponsoredFailureViewModel";

const mockClose = jest.fn();
const mockOperationRetry = jest.fn();
const mockResetStatus = jest.fn();
const mockRetry = jest.fn();
const mockStopSigning = jest.fn();
let mockSponsoredState: Record<string, unknown>;
let mockMainAccount: Record<string, unknown> | null;
let mockFeeCurrencyTicker: string;
let mockSendingAccount: Record<string, unknown>;

jest.mock("~/context/Locale", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params ? `${key} ${JSON.stringify(params)}` : key,
  }),
}));
jest.mock("~/context/hooks", () => ({
  useSelector: (selector: () => unknown) => selector(),
}));
jest.mock("~/reducers/settings", () => ({
  localeSelector: () => "en-GB",
}));
jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: {
      account: { account: mockSendingAccount, currency: { ticker: "USDT" } },
      transaction: { transaction: { amount: new BigNumber(1_000_000), useAllAmount: false } },
    },
  }),
  useSendFlowActions: () => ({
    close: mockClose,
    operation: { onRetry: mockOperationRetry },
    status: { resetStatus: mockResetStatus },
  }),
}));
jest.mock("../../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: () => ({ flow: "send" }),
}));
jest.mock("../../../../context/SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ flowSessionId: "session-1" }),
}));
jest.mock("../../../../context/SendSignatureContext", () => ({
  useSendSignature: () => ({ stopSigning: mockStopSigning }),
}));
jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({
    state: mockSponsoredState,
    actions: { retry: mockRetry },
    providerName: "Provider",
    feeCurrencyTicker: mockFeeCurrencyTicker,
    mainAccount: mockMainAccount,
  }),
}));

const USDT_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const RENT_PAYMENT = {
  asset: {
    type: "trc20",
    assetReference: USDT_CONTRACT,
    unit: { name: "USDT", code: "USDT", magnitude: 6 },
  },
  amount: 3_200_000n,
};
const TRX_ASSET = { type: "native", unit: { name: "TRX", code: "TRX", magnitude: 6 } };
const holdingUsdt = (spendable: number, spendableSun = 0) => ({
  id: "tron",
  currency: { ticker: "TRX" },
  spendableBalance: new BigNumber(spendableSun),
  pendingOperations: [],
  subAccounts: [
    {
      id: "usdt",
      token: { contractAddress: USDT_CONTRACT },
      spendableBalance: new BigNumber(spendable),
      pendingOperations: [],
    },
  ],
});

const failed = (failureKind: string, overrides: Record<string, unknown> = {}) => ({
  ...IDLE_SPONSORED_STATE,
  phase: SPONSORED_PHASE.FAILED,
  failureKind,
  failureError: new Error("boom"),
  rentPayment: RENT_PAYMENT,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockMainAccount = holdingUsdt(10_000_000);
  mockFeeCurrencyTicker = "USDT";
  mockSendingAccount = { id: "usdt" };
});

describe("useSponsoredFailureViewModel", () => {
  it.each([
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, "send.newSendFlow.sponsoredFailure.rentPayment"],
    [SPONSORED_FAILURE_KIND.TRANSFER, "send.newSendFlow.sponsoredFailure.transfer"],
  ])("explains a %s failure and offers a plain retry", (failureKind, messageKey) => {
    mockSponsoredState = failed(failureKind);

    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toContain(messageKey);
    expect(result.current.retryLabel).toBe("send.newSendFlow.sponsoredFailure.retry");
    expect(result.current.retryDisabled).toBe(false);
  });

  it.each([
    [SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED, {}, "paymentUnconfirmed", "txA", ""],
    [SPONSORED_FAILURE_KIND.DELIVERY_FAILED, {}, "deliveryFailed", "txA", " (txA)"],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
      { transferBlock: "energy" },
      "blockedEnergy",
      "txA",
      " (txA)",
    ],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
      { transferBlock: "fee" },
      "blockedFee",
      "txA",
      " (txA)",
    ],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
      { transferBlock: "trx" },
      "blockedTrx",
      "txA",
      " (txA)",
    ],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
      { transferBlock: "token" },
      "blockedToken",
      "txA",
      " (txA)",
    ],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
      { transferBlock: "unreadable" },
      "blockedUnreadable",
      "txA",
      " (txA)",
    ],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED,
      { unresolvedTransfer: { txId: "txC", signedOperation: {}, sent: null } },
      "transferUnconfirmed",
      "txC",
      " (txA)",
    ],
  ])(
    "offers to check a %s failure again, %j, naming the transaction it is about and the rent payment to refund",
    (failureKind, overrides, message, txId, paymentTxidSuffix) => {
      mockSponsoredState = failed(failureKind, { paymentTxId: "txA", ...overrides });
      const { result } = renderHook(() => useSponsoredFailureViewModel());

      expect(result.current.message).toContain(`send.newSendFlow.sponsoredFailure.${message} `);
      expect(result.current.message).toContain(`"txidSuffix":" (${txId})"`);
      expect(result.current.message).toContain(`"paymentTxidSuffix":"${paymentTxidSuffix}"`);
      expect(result.current.message).toContain('"provider":"Provider"');
      expect(result.current.message).toContain('"currency":"USDT","nativeCurrency":"TRX"');
      expect(result.current.retryLabel).toBe("send.newSendFlow.sponsoredFailure.checkAgain");
      expect(result.current.retryDisabled).toBe(false);

      act(() => result.current.onRetry());

      expect(mockRetry).toHaveBeenCalledTimes(1);
      expect(mockStopSigning).not.toHaveBeenCalled();
    },
  );

  it.each([
    [SPONSORED_FAILURE_KIND.PAYMENT_FAILED, "paymentFailed"],
    [SPONSORED_FAILURE_KIND.ORDER_REFUNDED, "orderRefunded"],
  ])("closes the signing overlay to start again after %s", (kind, message) => {
    mockSponsoredState = failed(kind, { paymentTxId: "txA" });
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toContain(`send.newSendFlow.sponsoredFailure.${message}`);
    expect(result.current.retryLabel).toBe("send.newSendFlow.sponsoredFailure.startAgain");

    act(() => result.current.onRetry());

    expect(mockRetry).toHaveBeenCalledTimes(1);
    expect(mockStopSigning).toHaveBeenCalledTimes(1);
  });

  it("says a transfer failed on-chain, and lets the user sign another", () => {
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.TRANSFER, {
      failureError: new SponsoredTransferFailedError(),
    });
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toContain("send.newSendFlow.sponsoredFailure.transferFailed");
    expect(result.current.retryLabel).toBe("send.newSendFlow.sponsoredFailure.retry");
  });

  it("reports a short fee-token balance from the craft as insufficient funds", () => {
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.RENT_PAYMENT, {
      rentOrderRejection: { reason: "insufficientBalance" },
    });

    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toContain("send.newSendFlow.feePayment.insufficientFunds");
    expect(result.current.retryBlockedMessage).toBeNull();
  });

  it("names TRX once when the refused rent is paid in it, and keeps Retry off until it fits", () => {
    const notEnoughTrx =
      'send.newSendFlow.feePayment.insufficientNativeFunds {"nativeCurrency":"TRX","provider":"Provider"}';
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.RENT_PAYMENT, {
      rentOrderRejection: { reason: "insufficientBalance" },
      boundOffer: {
        asset: TRX_ASSET,
        rent: 2_000_000n,
        networkFees: { rentPayment: 0n, transfer: 0n },
      },
    });

    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toBe(notEnoughTrx);
    expect(result.current.retryDisabled).toBe(true);
    expect(result.current.retryBlockedMessage).toBeNull();
  });

  it("reports an order refused for the amount as insufficient USDT once, and keeps Retry off", () => {
    const notEnoughUsdt = 'send.newSendFlow.feePayment.insufficientAmountFunds {"currency":"USDT"}';
    mockMainAccount = holdingUsdt(999_999, 10_000_000);
    mockSendingAccount = {
      type: "TokenAccount",
      id: "usdt",
      token: { ticker: "USDT", contractAddress: USDT_CONTRACT },
      spendableBalance: new BigNumber(999_999),
      pendingOperations: [],
    };
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.RENT_PAYMENT, {
      failureError: new SponsoredAmountShortfallError(),
      rentPayment: null,
      rentOrderRejection: { reason: "insufficientBalance" },
      boundOffer: {
        asset: TRX_ASSET,
        rent: 2_000_000n,
        networkFees: { rentPayment: 268_000n, transfer: 132_000n },
      },
    });

    const { result } = renderHook(() => useSponsoredFailureViewModel());
    act(() => result.current.onRetry());

    expect(result.current.message).toBe(notEnoughUsdt);
    expect(result.current.retryDisabled).toBe(true);
    expect(result.current.retryBlockedMessage).toBeNull();
    expect(mockRetry).not.toHaveBeenCalled();
  });

  describe("an order priced above the approved fee", () => {
    const priceRose = failed(SPONSORED_FAILURE_KIND.RENT_PAYMENT, {
      rentPayment: null,
      rentOrderRejection: {
        reason: "priceAboveApproved",
        offered: { ...RENT_PAYMENT, amount: 3_500_000n },
      },
    });

    it("shows the new price and offers to accept it", () => {
      mockSponsoredState = priceRose;

      const { result } = renderHook(() => useSponsoredFailureViewModel());
      act(() => result.current.onRetry());

      expect(result.current.message).toContain("send.newSendFlow.sponsoredFailure.priceIncreased");
      expect(result.current.message).toMatch(/"fee":"3\.5\sUSDT"/);
      expect(result.current.retryLabel).toBe("send.newSendFlow.sponsoredFailure.acceptPrice");
      expect(mockRetry).toHaveBeenCalled();
    });

    it("keeps Accept off when the balance can't pay the new price next to the amount", () => {
      mockMainAccount = holdingUsdt(4_400_000);
      mockSponsoredState = priceRose;

      const { result } = renderHook(() => useSponsoredFailureViewModel());
      act(() => result.current.onRetry());

      expect(result.current.retryDisabled).toBe(true);
      expect(result.current.retryBlockedMessage).toContain(
        "send.newSendFlow.feePayment.insufficientFunds",
      );
      expect(mockRetry).not.toHaveBeenCalled();
    });
  });

  it("names the paid rent's currency once the live quote is gone", () => {
    mockFeeCurrencyTicker = "";
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.RENT_PAYMENT, {
      rentOrderRejection: { reason: "insufficientBalance" },
    });

    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toContain('"feeCurrency":"USDT"');
  });

  it("clears the failed transfer's status before retrying", () => {
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.TRANSFER);
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    act(() => result.current.onRetry());

    expect(mockOperationRetry).toHaveBeenCalled();
    expect(mockResetStatus).toHaveBeenCalled();
    expect(mockRetry).toHaveBeenCalled();
  });

  it("closes the flow on cancel", () => {
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.TRANSFER);
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    act(() => result.current.onCancel());

    expect(mockClose).toHaveBeenCalled();
  });

  it.each([
    ["retry", "onRetry"],
    ["cancel", "onCancel"],
  ] as const)("tracks the %s click with the failure kind", (button, handler) => {
    mockSponsoredState = failed(SPONSORED_FAILURE_KIND.TRANSFER);
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    act(() => result.current[handler]());

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button,
      page: "step sponsored failure",
      failure_kind: SPONSORED_FAILURE_KIND.TRANSFER,
      flow_session_id: "session-1",
      flow: "send",
    });
  });
});
