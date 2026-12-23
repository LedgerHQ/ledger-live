import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ExecutorState } from "@features/platform-device-intent";
import { IDLE_SPONSORED_STATE } from "@ledgerhq/live-common/flows/send/sponsored/fixtures/state";
import { SPONSORED_PHASE } from "@ledgerhq/live-common/flows/send/sponsored/types";
import { isSendConfirmationRetryable } from "@ledgerhq/live-common/flows/send/presentBroadcastError";
import type { SignTransactionIntentJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import { useSignatureViewModel } from "../useSignatureViewModel";

const mockBroadcast = jest.fn();
const mockFinishSigning = jest.fn();
const mockStopSigning = jest.fn();
const mockOperation = {
  onSigned: jest.fn(),
  onTransactionError: jest.fn(),
  onOperationBroadcasted: jest.fn(),
};
const mockStatus = {
  resetStatus: jest.fn(),
  setError: jest.fn(),
  setSuccess: jest.fn(),
};
const mockAccount = {
  type: "Account",
  id: "ethereum-account",
  currency: { ticker: "ETH", name: "Ethereum" },
};

jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => ({
  useBroadcast: () => mockBroadcast,
}));
jest.mock("@features/platform-device-intent", () => ({
  createIntent: jest.fn(),
}));
jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(),
}));
jest.mock("~/datadog", () => ({ broadcastLogger: {} }));
jest.mock("~/context/hooks", () => ({
  useDispatch: () => jest.fn(),
  useSelector: () => false,
}));
jest.mock("../../intents/signTransactionIntent/intentLWMDefinition", () => ({
  signTransactionIntentLWMDefinition: {},
}));
jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowActions: () => ({ operation: mockOperation, status: mockStatus }),
  useSendFlowData: () => ({
    state: {
      account: { account: mockAccount, parentAccount: null, currency: null },
      transaction: { transaction: null, status: null },
      recipient: null,
    },
  }),
}));
jest.mock("../../../../context/SendSignatureContext", () => ({
  useSendSignature: () => ({ finishSigning: mockFinishSigning, stopSigning: mockStopSigning }),
}));
const mockSponsoredActions = {
  sendTransfer: jest.fn(),
  onTransferSuccess: jest.fn(),
  onTransferError: jest.fn(),
};
let mockSponsoredState: Record<string, unknown> = {};
jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({ state: mockSponsoredState, actions: mockSponsoredActions }),
}));
jest.mock("../useSignatureTracking", () => ({
  useSignatureTracking: () => ({
    trackDeviceConfirmation: jest.fn(),
    trackSignatureError: jest.fn(),
  }),
}));

const signedJobState = {
  type: "signed",
  signedOperation: { signature: "sig", operation: {} },
} as unknown as SignTransactionIntentJobState;

beforeEach(() => {
  jest.clearAllMocks();
  mockSponsoredState = IDLE_SPONSORED_STATE;
});

describe("useSignatureViewModel broadcast", () => {
  it("presents a node rejection after signing as a non-retryable broadcast error", async () => {
    mockBroadcast.mockRejectedValueOnce(
      Object.assign(new Error("node rejected transaction"), { name: "LedgerAPI4xx" }),
    );
    const { result } = renderHook(() => useSignatureViewModel());

    act(() => result.current.onIntentJobStateChanged(signedJobState));

    await waitFor(() => expect(mockOperation.onTransactionError).toHaveBeenCalledTimes(1));
    const error = mockOperation.onTransactionError.mock.calls[0][0];
    expect(mockOperation.onSigned).toHaveBeenCalledTimes(1);
    expect(error).toMatchObject({
      name: "TransactionBroadcastError",
      message: "node rejected transaction",
      coin: "ETH",
      networkName: "Ethereum",
    });
    expect(isSendConfirmationRetryable(error)).toBe(false);
    expect(mockFinishSigning).toHaveBeenCalledTimes(1);
  });

  it("stays on the device screen for a standard send", () => {
    mockBroadcast.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useSignatureViewModel());

    act(() => result.current.onIntentJobStateChanged(signedJobState));
    act(() => result.current.onIntentJobComplete());

    expect(result.current.isSettlingTransfer).toBe(false);
  });

  it("keeps a serialized network rejection retryable", async () => {
    mockBroadcast.mockRejectedValueOnce({ name: "NetworkDown", message: "offline" });
    const { result } = renderHook(() => useSignatureViewModel());

    act(() => result.current.onIntentJobStateChanged(signedJobState));

    await waitFor(() => expect(mockOperation.onTransactionError).toHaveBeenCalledTimes(1));
    const error = mockOperation.onTransactionError.mock.calls[0][0];
    expect(error).toMatchObject({ name: "TransactionBroadcastError", message: "offline" });
    expect(isSendConfirmationRetryable(error)).toBe(true);
    expect(mockFinishSigning).toHaveBeenCalledTimes(1);
  });

  describe("for the transfer a rent was paid for", () => {
    const TRANSFER = {
      ...IDLE_SPONSORED_STATE,
      phase: SPONSORED_PHASE.TRANSFER,
      paymentTxId: "rent-tx",
    };
    const { signedOperation } = signedJobState as { signedOperation: unknown };

    beforeEach(() => {
      mockSponsoredActions.sendTransfer.mockResolvedValue({ id: "op" });
    });

    it("sends the signed transfer through the sponsored flow", async () => {
      mockSponsoredState = TRANSFER;
      const { result } = renderHook(() => useSignatureViewModel());

      expect(result.current.isSettlingTransfer).toBe(false);
      act(() => result.current.onIntentJobStateChanged(signedJobState));

      await waitFor(() =>
        expect(mockSponsoredActions.onTransferSuccess).toHaveBeenCalledWith("rent-tx"),
      );
      expect(mockSponsoredActions.sendTransfer).toHaveBeenCalledWith(
        signedOperation,
        "rent-tx",
        mockBroadcast,
      );
      expect(mockBroadcast).not.toHaveBeenCalled();
    });

    it.each([
      ["its job ends", (vm: ReturnType<typeof useSignatureViewModel>) => vm.onIntentJobComplete()],
      [
        "the device disconnects",
        (vm: ReturnType<typeof useSignatureViewModel>) =>
          vm.onExecutorStateChanged({ type: "deviceDisconnected" } as ExecutorState),
      ],
    ])("leaves the device screen for the loader once it signed and %s", (_label, end) => {
      mockSponsoredState = TRANSFER;
      mockSponsoredActions.sendTransfer.mockReturnValue(new Promise(() => {}));
      const { result } = renderHook(() => useSignatureViewModel());

      act(() => end(result.current));
      expect(result.current.isSettlingTransfer).toBe(false);
      act(() => result.current.onIntentJobStateChanged(signedJobState));
      expect(result.current.isSettlingTransfer).toBe(false);

      act(() => end(result.current));

      expect(result.current.isSettlingTransfer).toBe(true);
      expect(mockSponsoredActions.sendTransfer).toHaveBeenCalledTimes(1);
      act(() => result.current.onUserCancel());
      expect(mockStopSigning).not.toHaveBeenCalled();
    });

    it("settles a transfer sent before without asking for another signature", async () => {
      mockSponsoredState = {
        ...TRANSFER,
        unresolvedTransfer: { txId: "txC", signedOperation, sent: null },
      };
      const { result } = renderHook(() => useSignatureViewModel());

      expect(result.current.isSettlingTransfer).toBe(true);
      expect(result.current.request).toBeNull();
      await waitFor(() => expect(mockFinishSigning).toHaveBeenCalledTimes(1));
      expect(mockSponsoredActions.sendTransfer).toHaveBeenCalledTimes(1);
    });
  });
});
