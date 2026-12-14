import BigNumber from "bignumber.js";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Account } from "@ledgerhq/types-live";
import {
  mockEvmSendOperation,
  mockSolanaSendOperation,
} from "@domain/entity-agent-intent/schema.mock";
import type { SwapQuote } from "@features/platform-agent-intent/swap";
import { renderHook, waitFor } from "@tests/test-renderer";
import {
  useAgentIntentEstimatedFee,
  useAgentIntentEstimatedSwapFee,
} from "./useAgentIntentEstimatedFee";

jest.mock("@ledgerhq/live-common/bridge/index", () => ({ getAccountBridge: jest.fn() }));

const ACCOUNT = { id: "js:2:ethereum:0x71C7" } as Account;
const OPERATION = mockEvmSendOperation({ amount: "1500000000000000000", feeStrategy: "fast" });

const bridge = {
  createTransaction: jest.fn(),
  updateTransaction: jest.fn((transaction: object, patch: object) => ({
    ...transaction,
    ...patch,
  })),
  prepareTransaction: jest.fn(async (_account: Account, transaction: object) => transaction),
  getTransactionStatus: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getAccountBridge).mockResolvedValue(bridge as never);
  bridge.createTransaction.mockReturnValue({ family: "evm" });
  bridge.getTransactionStatus.mockResolvedValue({ estimatedFees: new BigNumber("21000000000000") });
});

describe("useAgentIntentEstimatedFee", () => {
  it("should estimate the send to the recipient at the fee strategy the agent requested", async () => {
    const { result } = renderHook(() => useAgentIntentEstimatedFee(ACCOUNT, OPERATION));

    await waitFor(() => expect(result.current).toBe("21000000000000"));
    expect(bridge.getTransactionStatus).toHaveBeenCalledWith(ACCOUNT, {
      family: "evm",
      recipient: OPERATION.recipient,
      amount: new BigNumber("1500000000000000000"),
      feesStrategy: "fast",
    });
  });

  it("should estimate a Solana send with its memo, as the send flow attaches it", async () => {
    bridge.createTransaction.mockReturnValue({ family: "solana" });
    const operation = mockSolanaSendOperation({ memo: "invoice 42" });
    const { result } = renderHook(() => useAgentIntentEstimatedFee(ACCOUNT, operation));

    await waitFor(() => expect(result.current).toBe("21000000000000"));
    expect(bridge.getTransactionStatus).toHaveBeenCalledWith(ACCOUNT, {
      family: "solana",
      recipient: operation.recipient,
      amount: new BigNumber(operation.amount),
      memoType: "TEXT",
      memoValue: "invoice 42",
    });
  });

  it("should include the fees beyond gas the network charges, such as an L1 data fee", async () => {
    bridge.getTransactionStatus.mockResolvedValue({
      estimatedFees: new BigNumber("21000000000000"),
      totalFees: new BigNumber("21000000450000"),
    });
    const { result } = renderHook(() => useAgentIntentEstimatedFee(ACCOUNT, OPERATION));

    await waitFor(() => expect(result.current).toBe("21000000450000"));
  });

  it("should give no fee without an account to send from", () => {
    const { result } = renderHook(() => useAgentIntentEstimatedFee(undefined, OPERATION));

    expect(result.current).toBeUndefined();
    expect(getAccountBridge).not.toHaveBeenCalled();
  });

  it("should give no fee when the bridge cannot estimate it", async () => {
    bridge.getTransactionStatus.mockRejectedValue(new Error("network down"));
    const { result } = renderHook(() => useAgentIntentEstimatedFee(ACCOUNT, OPERATION));

    await waitFor(() => expect(bridge.getTransactionStatus).toHaveBeenCalled());
    expect(result.current).toBeUndefined();
  });

  it("should drop the fee of a previous send", async () => {
    let operation = OPERATION;
    const { result, rerender } = renderHook(() => useAgentIntentEstimatedFee(ACCOUNT, operation));
    await waitFor(() => expect(result.current).toBe("21000000000000"));
    bridge.getTransactionStatus.mockReturnValue(new Promise(() => undefined));

    operation = mockEvmSendOperation({ amount: "1" });
    rerender({});

    expect(result.current).toBeUndefined();
  });
});

describe("useAgentIntentEstimatedSwapFee", () => {
  const SENDER = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
  const quote = (): SwapQuote => ({
    provider: "lifi",
    providerType: "CEX",
    type: "float",
    fromAmount: "0.1",
    toAmount: "266.4",
    gasLimit: "300000",
    approvalRequired: false,
  });

  it("should estimate the fee of the quote's gas limit, with the craft's margin, at the network's gas price", async () => {
    const answered = quote();
    const { result } = renderHook(() => useAgentIntentEstimatedSwapFee(ACCOUNT, SENDER, answered));

    await waitFor(() => expect(result.current).toBe("21000000000000"));
    expect(bridge.getTransactionStatus).toHaveBeenCalledWith(ACCOUNT, {
      family: "evm",
      recipient: SENDER,
      amount: new BigNumber(0),
      customGasLimit: new BigNumber(390_000),
    });
  });

  it("should give no fee before the live quote answers", () => {
    const { result } = renderHook(() => useAgentIntentEstimatedSwapFee(ACCOUNT, SENDER, undefined));

    expect(result.current).toBeUndefined();
    expect(getAccountBridge).not.toHaveBeenCalled();
  });

  it("should not estimate again while the quote stays the same", async () => {
    const answered = quote();
    const { result, rerender } = renderHook(() =>
      useAgentIntentEstimatedSwapFee(ACCOUNT, SENDER, answered),
    );
    await waitFor(() => expect(result.current).toBe("21000000000000"));

    rerender({});

    expect(result.current).toBe("21000000000000");
    expect(bridge.getTransactionStatus).toHaveBeenCalledTimes(1);
  });

  it("should estimate again on each quote refresh, showing the previous fee meanwhile", async () => {
    let answered = quote();
    const { result, rerender } = renderHook(() =>
      useAgentIntentEstimatedSwapFee(ACCOUNT, SENDER, answered),
    );
    await waitFor(() => expect(result.current).toBe("21000000000000"));
    bridge.getTransactionStatus.mockResolvedValue({
      estimatedFees: new BigNumber("42000000000000"),
    });

    answered = quote();
    rerender({});

    expect(result.current).toBe("21000000000000");
    await waitFor(() => expect(result.current).toBe("42000000000000"));
    expect(bridge.getTransactionStatus).toHaveBeenCalledTimes(2);
  });

  it("should recover from a failed estimate on the next quote refresh", async () => {
    bridge.getTransactionStatus.mockRejectedValueOnce(new Error("network down"));
    let answered = quote();
    const { result, rerender } = renderHook(() =>
      useAgentIntentEstimatedSwapFee(ACCOUNT, SENDER, answered),
    );
    await waitFor(() => expect(bridge.getTransactionStatus).toHaveBeenCalledTimes(1));
    expect(result.current).toBeUndefined();

    answered = quote();
    rerender({});

    await waitFor(() => expect(result.current).toBe("21000000000000"));
  });
});
