import BigNumber from "bignumber.js";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Account } from "@ledgerhq/types-live";
import { mockEvmSendOperation } from "@domain/entity-agent-intent/schema.mock";
import { renderHook, waitFor } from "@tests/test-renderer";
import { useAgentIntentEstimatedFee } from "./useAgentIntentEstimatedFee";

jest.mock("@ledgerhq/live-common/bridge/index", () => ({ getAccountBridge: jest.fn() }));

const ACCOUNT = { id: "js:2:ethereum:0x71C7" } as Account;
const OPERATION = mockEvmSendOperation({ amount: "1500000000000000000" });

const bridge = {
  createTransaction: jest.fn(() => ({ family: "evm" })),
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
  bridge.getTransactionStatus.mockResolvedValue({ estimatedFees: new BigNumber("21000000000000") });
});

describe("useAgentIntentEstimatedFee", () => {
  it("should estimate what the account's bridge charges to send the amount to the recipient", async () => {
    const { result } = renderHook(() => useAgentIntentEstimatedFee(ACCOUNT, OPERATION));

    await waitFor(() => expect(result.current).toBe("21000000000000"));
    expect(bridge.getTransactionStatus).toHaveBeenCalledWith(ACCOUNT, {
      family: "evm",
      recipient: OPERATION.recipient,
      amount: new BigNumber("1500000000000000000"),
    });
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
