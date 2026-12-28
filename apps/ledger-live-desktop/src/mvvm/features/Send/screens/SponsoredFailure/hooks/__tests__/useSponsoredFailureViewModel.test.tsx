import BigNumber from "bignumber.js";
import type { Account, SignedOperation, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  SponsoredFeeAsset,
  SponsoredTransferBlock,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsored";
import {
  SponsoredAmountShortfallError,
  SponsoredTransferFailedError,
} from "@ledgerhq/live-common/flows/send/sponsored/errors";
import {
  TRX_APPROVED_OFFER,
  TRX_FEE_ASSET,
} from "@ledgerhq/live-common/flows/send/sponsored/fixtures/approvedOffer";
import { IDLE_SPONSORED_STATE } from "@ledgerhq/live-common/flows/send/sponsored/fixtures/state";
import type {
  SponsoredFailureKind,
  SponsoredState,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import { renderHook } from "tests/testSetup";
import { track } from "@shared/analytics";
import {
  TRON_USDT_FEE_ASSET,
  createMockAccount,
  createMockTronUsdtAccount,
} from "../../../Recipient/__integrations__/__fixtures__/accounts";
import { useSponsoredFailureViewModel } from "../useSponsoredFailureViewModel";

const mockClose = jest.fn();
const mockOperationRetry = jest.fn();
const mockResetStatus = jest.fn();
const mockResetToStep = jest.fn();
jest.mock("LLD/features/FlowWizard/FlowWizardContext", () => ({
  useFlowWizard: () => ({ navigation: { resetToStep: mockResetToStep } }),
}));
let mockSendingAccount: TokenAccount | null = null;
let mockTransaction: { amount: BigNumber; useAllAmount: boolean } | null = null;
jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: {
      account: { account: mockSendingAccount, currency: { ticker: "USDT" } },
      transaction: { transaction: mockTransaction },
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

const mockRetry = jest.fn();
let mockSponsoredState: Partial<SponsoredState>;
let mockMainAccount: Account | null = null;

const tronHolding = (feeToken: TokenAccount, spendable = 0) =>
  createMockAccount({
    id: "mock_account_id",
    currency: getCryptoCurrencyById("tron"),
    spendableBalance: new BigNumber(spendable),
    subAccounts: [feeToken],
  });

jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({
    state: { ...IDLE_SPONSORED_STATE, ...mockSponsoredState },
    actions: { retry: mockRetry },
    providerName: "Provider",
    feeCurrencyTicker: "USDT",
    mainAccount: mockMainAccount,
  }),
}));

const refund = (paymentTxidSuffix: string) =>
  `Your rental fee payment was sent — contact Provider support for a refund${paymentTxidSuffix}. Refunds follow Provider's policy.`;

describe("useSponsoredFailureViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSponsoredState = { phase: "FAILED", failureKind: "RENT_PAYMENT", paymentTxId: null };
    mockSendingAccount = null;
    mockTransaction = null;
    mockMainAccount = null;
  });

  it("renders the RENT_PAYMENT message", () => {
    mockSponsoredState = { phase: "FAILED", failureKind: "RENT_PAYMENT", paymentTxId: null };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toBe("Fee payment failed — your funds were not moved.");
  });

  it("names the fee currency when the balance can't cover the amount and the rent", () => {
    mockSponsoredState = {
      phase: "FAILED",
      failureKind: "RENT_PAYMENT",
      paymentTxId: null,
      rentOrderRejection: { reason: "insufficientBalance" },
    };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toBe(
      "You don't have enough USDT to cover the amount and the Provider energy rental fee.",
    );
  });

  it("names TRX once when the refused rent is paid in it, and keeps Retry off until it fits", () => {
    const feeToken = createMockTronUsdtAccount();
    mockSendingAccount = feeToken;
    mockMainAccount = tronHolding(feeToken);
    mockTransaction = { amount: new BigNumber(0), useAllAmount: false };
    mockSponsoredState = {
      phase: "FAILED",
      failureKind: "RENT_PAYMENT",
      paymentTxId: null,
      rentOrderRejection: { reason: "insufficientBalance" },
      boundOffer: TRX_APPROVED_OFFER,
    };
    const { result } = renderHook(() => useSponsoredFailureViewModel());
    const notEnoughTrx = "You don't have enough TRX to pay the network fees with Provider.";

    expect(result.current.message).toBe(notEnoughTrx);
    expect(result.current.retryDisabled).toBe(true);
    expect(result.current.retryBlockedMessage).toBeNull();
  });

  it("reports an order refused for the amount as insufficient USDT once, and keeps Retry off", () => {
    const feeToken = createMockTronUsdtAccount({
      balance: new BigNumber(999_999),
      spendableBalance: new BigNumber(999_999),
    });
    mockSendingAccount = feeToken;
    mockMainAccount = tronHolding(feeToken, 10_000_000);
    mockTransaction = { amount: new BigNumber(1_000_000), useAllAmount: false };
    mockSponsoredState = {
      phase: "FAILED",
      failureKind: "RENT_PAYMENT",
      paymentTxId: null,
      failureError: new SponsoredAmountShortfallError(),
      rentOrderRejection: { reason: "insufficientBalance" },
      boundOffer: TRX_APPROVED_OFFER,
    };
    const { result } = renderHook(() => useSponsoredFailureViewModel());
    const notEnoughUsdt = "You don't have enough USDT to cover the amount.";

    expect(result.current.message).toBe(notEnoughUsdt);
    expect(result.current.retryDisabled).toBe(true);
    expect(result.current.retryBlockedMessage).toBeNull();

    result.current.onRetry();

    expect(mockRetry).not.toHaveBeenCalled();
  });

  it("shows the new price of an order above the approved fee and offers to accept it", () => {
    mockSponsoredState = {
      phase: "FAILED",
      failureKind: "RENT_PAYMENT",
      paymentTxId: null,
      rentOrderRejection: {
        reason: "priceAboveApproved",
        offered: { asset: TRON_USDT_FEE_ASSET, amount: 3_500_000n },
      },
    };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toMatch(
      /^The energy rental price went up to 3\.5\sUSDT\. Your funds were not moved\.$/,
    );
    expect(result.current.retryLabel).toBe("Accept new price");
    expect(result.current.retryDisabled).toBe(false);

    result.current.onRetry();

    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it("keeps Accept off when the balance can't pay the new price next to the amount", () => {
    const feeToken = createMockTronUsdtAccount({
      balance: new BigNumber(4_400_000),
      spendableBalance: new BigNumber(4_400_000),
    });
    mockSendingAccount = feeToken;
    mockMainAccount = tronHolding(feeToken);
    mockTransaction = { amount: new BigNumber(1_000_000), useAllAmount: false };
    mockSponsoredState = {
      phase: "FAILED",
      failureKind: "RENT_PAYMENT",
      paymentTxId: null,
      rentOrderRejection: {
        reason: "priceAboveApproved",
        offered: { asset: TRON_USDT_FEE_ASSET, amount: 3_500_000n },
      },
    };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.retryDisabled).toBe(true);
    expect(result.current.retryBlockedMessage).toBe(
      "You don't have enough USDT to cover the amount and the Provider energy rental fee.",
    );

    result.current.onRetry();

    expect(mockRetry).not.toHaveBeenCalled();
  });

  it("omits the txid parenthetical entirely when paymentTxId is null", () => {
    mockSponsoredState = { phase: "FAILED", failureKind: "DELIVERY_FAILED", paymentTxId: null };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).not.toContain("null");
    expect(result.current.message).not.toContain("()");
    expect(result.current.message).toBe(
      `We couldn't confirm that the energy arrived. ${refund("")}`,
    );
  });

  describe("once the rent payment was sent", () => {
    const fail = (failureKind: SponsoredFailureKind, state: Partial<SponsoredState> = {}) => {
      mockMainAccount = tronHolding(createMockTronUsdtAccount());
      mockSponsoredState = { phase: "FAILED", failureKind, paymentTxId: "tx-a", ...state };
      return renderHook(() => useSponsoredFailureViewModel()).result.current;
    };

    it("checks an unconfirmed payment again without paying", () => {
      const { message, retryLabel, retryDisabled, onRetry } = fail("PAYMENT_UNCONFIRMED");

      expect(message).toBe(
        "We couldn't confirm your payment to Provider yet (tx-a). It may still go through — checking again won't charge you.",
      );
      expect(retryLabel).toBe("Check again");
      expect(retryDisabled).toBe(false);

      onRetry();

      expect(mockRetry).toHaveBeenCalledTimes(1);
      expect(mockResetToStep).not.toHaveBeenCalled();
    });

    it.each([
      [
        "PAYMENT_FAILED",
        "Your payment to Provider didn't go through (tx-a). You didn't pay for the rental, but the network may have charged a fee for the failed payment.",
      ],
      [
        "ORDER_REFUNDED",
        "Provider closed your energy rental order (tx-a) without delivering all of its energy. You can start again.",
      ],
    ] as const)("goes back to Amount to start again after %s", (kind, expected) => {
      const { message, retryLabel, onRetry } = fail(kind);

      expect(message).toBe(expected);
      expect(retryLabel).toBe("Start again");

      onRetry();

      expect(mockRetry).toHaveBeenCalledTimes(1);
      expect(mockResetToStep).toHaveBeenCalledWith(SEND_FLOW_STEP.AMOUNT);
    });

    it("looks for the same order's energy again instead of offering to pay twice", () => {
      const { message, retryLabel } = fail("DELIVERY_FAILED");

      expect(message).toBe(`We couldn't confirm that the energy arrived. ${refund(" (tx-a)")}`);
      expect(retryLabel).toBe("Check again");
    });

    it.each<[SponsoredTransferBlock, string]>([
      ["energy", "the rented energy is no longer available"],
      ["fee", "its network fee is now higher than the one you approved"],
      ["trx", "you don't have enough TRX for its network fee"],
      ["token", "you don't have enough USDT"],
      ["unreadable", "we couldn't check its network fee"],
    ])("says why a transfer blocked for %s wasn't sent", (transferBlock, reason) => {
      const { message, retryLabel } = fail("TRANSFER_BLOCKED", { transferBlock });

      expect(message).toContain(`Your transfer wasn't sent because ${reason}.`);
      expect(message).toContain(refund(" (tx-a)"));
      expect(retryLabel).toBe("Check again");
    });

    it("gives the transfer's own id while its outcome is unknown", () => {
      const { message, retryLabel } = fail("TRANSFER_UNCONFIRMED", {
        unresolvedTransfer: {
          txId: "tx-c",
          signedOperation: {} as SignedOperation,
          sent: null,
        },
      });

      expect(message).toBe(
        `We couldn't confirm your transfer yet (tx-c). It may still go through, so check your account's history before starting a new one. Checking again may resend this same transfer, which can't go through twice. ${refund(" (tx-a)")}`,
      );
      expect(retryLabel).toBe("Check again");
    });

    it.each<[string, SponsoredFailureKind, Partial<SponsoredState>]>([
      ["DELIVERY_FAILED", "DELIVERY_FAILED", {}],
      ["TRANSFER_BLOCKED", "TRANSFER_BLOCKED", { transferBlock: "trx" }],
    ])("points a %s rent paid in TRX to the provider's refund", (_label, failureKind, state) => {
      const { message } = fail(failureKind, {
        ...state,
        boundOffer: TRX_APPROVED_OFFER,
        rentPayment: { asset: TRX_FEE_ASSET, amount: 2_000_000n },
      });

      expect(message).toContain(refund(" (tx-a)"));
    });

    it("says a transfer failed on-chain, and lets the user sign another", () => {
      const { message, retryLabel } = fail("TRANSFER", {
        failureError: new SponsoredTransferFailedError(),
      });

      expect(message).toBe(
        `Your transfer failed on the network, so your funds weren't sent. Before you sign again, we'll check that the rented energy still covers it. ${refund(" (tx-a)")}`,
      );
      expect(retryLabel).toBe("Retry");
    });
  });

  it.each<SponsoredFailureKind>(["RENT_PAYMENT", "TRANSFER"])(
    "keeps the plain retry label for %s",
    failureKind => {
      mockSponsoredState = { phase: "FAILED", failureKind, paymentTxId: null };
      const { result } = renderHook(() => useSponsoredFailureViewModel());

      expect(result.current.retryLabel).toBe("Retry");
    },
  );

  it("renders the TRANSFER message", () => {
    mockSponsoredState = { phase: "FAILED", failureKind: "TRANSFER", paymentTxId: null };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toBe(
      `Your transfer wasn't sent. Before you sign again, we'll check that the rented energy still covers it. ${refund("")}`,
    );
  });

  it("renders nothing crash-free for a null failureKind", () => {
    mockSponsoredState = { phase: "FAILED", failureKind: null, paymentTxId: null };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    expect(result.current.message).toBeNull();
  });

  it("clears the failed operation and flow status, then calls actions.retry() on retry", () => {
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    result.current.onRetry();

    expect(mockOperationRetry).toHaveBeenCalledTimes(1);
    expect(mockResetStatus).toHaveBeenCalledTimes(1);
    expect(mockRetry).toHaveBeenCalledTimes(1);
    const [retryOrder] = mockRetry.mock.invocationCallOrder;
    expect(mockOperationRetry.mock.invocationCallOrder[0]).toBeLessThan(retryOrder);
    expect(mockResetStatus.mock.invocationCallOrder[0]).toBeLessThan(retryOrder);
  });

  it("calls close() on cancel", () => {
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    result.current.onCancel();

    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["retry", "onRetry"],
    ["cancel", "onCancel"],
  ] as const)("tracks the %s click with the failure kind", (button, handler) => {
    mockSponsoredState = { phase: "FAILED", failureKind: "TRANSFER", paymentTxId: "tx-a" };
    const { result } = renderHook(() => useSponsoredFailureViewModel());

    result.current[handler]();

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button,
      page: "step sponsored failure",
      failure_kind: "TRANSFER",
      flow_session_id: "session-1",
      flow: "send",
    });
  });
});
