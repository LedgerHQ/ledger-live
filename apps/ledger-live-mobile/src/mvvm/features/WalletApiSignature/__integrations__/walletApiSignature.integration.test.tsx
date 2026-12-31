import React, { useEffect } from "react";
import BigNumber from "bignumber.js";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { render, waitFor, act, withFlagOverrides } from "@tests/test-renderer";
import TransactionSignatureDrawer from "../components/TransactionSignatureDrawer";
import MessageSignatureDrawer from "../components/MessageSignatureDrawer";
import RawTransactionSignatureDrawer from "../components/RawTransactionSignatureDrawer";
import type { WalletApiDeviceIntentSignRequest } from "../components/TransactionSignatureDrawer";
import type { WalletApiDeviceIntentSignMessageRequest } from "../components/MessageSignatureDrawer";
import type { WalletApiDeviceIntentSignRawRequest } from "../components/RawTransactionSignatureDrawer";
import {
  useWalletApiSignatureQueue,
  type UseWalletApiSignatureQueueResult,
} from "@features/platform-wallet-api-sign";
import { handlers as signatureCancelHandlers } from "@features/platform-wallet-api-signature-cancel";

// The Device Intent Executor drives a real device connection + bottom sheet, which cannot
// run in jest. We mock it to a marker view and capture its props, so this test focuses on
// the feature wiring: each drawer container resolves its init input, builds the intent, and
// forwards the executor callbacks to the wallet-api promise handlers.
type ExecutorProps = {
  sourceFlow: string;
  analyticsProperties?: Record<string, unknown>;
  intent: { onResult?: (result: unknown) => void };
  intentComponentExtraProps?: Record<string, unknown>;
  onIntentJobStateChanged: (state: { type: string; [key: string]: unknown }) => void;
  onIntentJobComplete: () => void;
  onIntentJobError: (error: unknown) => void;
  onUserCancel: (failure?: { failureType: string; countsAsFailure: boolean } | null) => void;
};

let mockExecutorProps: ExecutorProps | undefined;

jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    buildDeviceInitializationInput: jest.fn(() => Promise.resolve({ appName: "Ethereum" })),
    DeviceIntentExecutor: (props: ExecutorProps) => {
      mockExecutorProps = props;
      return ReactModule.createElement(View, { testID: "device-intent-executor" });
    },
  };
});

jest.mock("@features/platform-device-intent", () => ({
  createIntent: jest.fn(
    (definition: unknown, input: unknown, listeners?: Record<string, unknown>) => ({
      uuid: "intent-1",
      definition,
      input,
      ...listeners,
    }),
  ),
}));

const mockCreateTransaction = jest.fn(() => ({ family: "ethereum", recipient: "" }));
const mockUpdateTransaction = jest.fn(
  (tx: Record<string, unknown>, patch: Record<string, unknown>) => ({
    ...tx,
    ...patch,
  }),
);
const mockPrepareTransaction = jest.fn((_account: unknown, tx: unknown) => Promise.resolve(tx));
const mockTransactionStatus = {
  errors: {},
  warnings: {} as Record<string, Error>,
  amount: new BigNumber(0),
  estimatedFees: new BigNumber("21000000000000"),
  totalSpent: new BigNumber("21000000000000"),
};
const mockGetTransactionStatus = jest.fn((_account: unknown, _tx: unknown) =>
  Promise.resolve(mockTransactionStatus),
);
const mockBridge = {
  prepareTransaction: mockPrepareTransaction,
  getTransactionStatus: mockGetTransactionStatus,
  createTransaction: mockCreateTransaction,
  updateTransaction: mockUpdateTransaction,
};
jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  getAccountBridge: jest.fn(() => Promise.resolve(mockBridge)),
}));

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: jest.fn(() => mockBridge),
}));

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/flows/send/uiConfig", () => ({
  getSendUiConfig: jest.fn(() => ({
    hasFeePresets: true,
    hasCustomFees: true,
    hasCoinControl: false,
    hasDefaultStrategy: false,
    hasFiatAmountInput: false,
  })),
}));

jest.mock("@ledgerhq/live-common/flows/send/effects/hooks/useFlowEffects", () => ({
  useFlowEffects: jest.fn(() => ({ loading: false, error: null })),
}));

// The presets estimation is covered in live-common: here, a preset only patches the transaction,
// which the fee step prepares again.
type MockNetworkFeesCoreParams = {
  transaction: { feesStrategy?: string };
  transactionActions: { updateTransaction: (updater: (tx: object) => object) => void };
};
jest.mock("@ledgerhq/live-common/flows/send/hooks/useNetworkFeesCore", () => ({
  useNetworkFeesCore: ({ transaction, transactionActions }: MockNetworkFeesCoreParams) => ({
    feesRowValue: "0.000021 ETH",
    feesRowSecondaryValue: null,
    selectedFeeStrategy: transaction.feesStrategy ?? null,
    selectedFeeStrategyId: transaction.feesStrategy ?? "medium",
    feeStrategyOptions: ["slow", "medium", "fast"].map(id => ({
      id,
      kind: "preset",
      sublabelFiat: null,
      sublabelCrypto: `${id} ETH`,
      sublabelLegend: null,
    })),
    onSelectFeeStrategyId: (id: string) =>
      transactionActions.updateTransaction(tx => ({ ...tx, feesStrategy: id })),
    hasCustomFees: true,
    hasCoinControl: false,
  }),
}));

jest.mock("@ledgerhq/live-common/bridge/descriptor/send/features", () => ({
  sendFeatures: { hasFeeRateLegend: jest.fn(() => false) },
}));

jest.mock("@ledgerhq/live-common/device-action/utils", () => ({
  FlowName: { unknown: "unknown" },
}));

jest.mock("@ledgerhq/live-common/hw/actions/app", () => ({
  dependenciesToAppRequests: jest.fn((deps?: string[]) =>
    (deps ?? []).map(appName => ({ appName })),
  ),
}));

jest.mock("../components/TransactionSignatureDrawer/intentDefinition", () => ({
  signTransactionIntentPlatformDefinition: { label: "Sign transaction" },
}));

jest.mock("../components/MessageSignatureDrawer/intentDefinition", () => ({
  signMessageIntentPlatformDefinition: { label: "Sign message" },
}));

jest.mock("../components/RawTransactionSignatureDrawer/intentDefinition", () => ({
  signRawTransactionIntentPlatformDefinition: { label: "Sign raw transaction" },
}));

const account = {
  id: "js:2:ethereum:0xabc:",
  type: "Account",
  currency: {
    type: "CryptoCurrency",
    id: "ethereum",
    family: "evm",
    name: "Ethereum",
    ticker: "ETH",
    units: [{ name: "ether", code: "ETH", magnitude: 18 }],
  },
};

const withFeeSelection = withFlagOverrides({
  llmWalletApiDeviceIntentSign: {
    enabled: true,
    params: { feeSelectionManifestIds: ["ledger-wallet-connect"] },
  },
});

function buildTransactionRequest(recipient: string, requestGroupId?: string) {
  const onSuccess = jest.fn();
  const onError = jest.fn();
  const request = {
    requestGroupId,
    account,
    parentAccount: undefined,
    liveTx: { family: "ethereum", recipient },
    appName: undefined,
    dependencies: undefined,
    manifestId: "ledger-wallet-connect",
    manifestName: "WalletConnect",
    onSuccess,
    onError,
  } as unknown as WalletApiDeviceIntentSignRequest;
  return { request, onSuccess, onError };
}

function buildMessageRequest(requestGroupId?: string) {
  const onError = jest.fn();
  const request = {
    account,
    parentAccount: undefined,
    message: { message: "hello" },
    appName: undefined,
    dependencies: undefined,
    manifestId: "ledger-wallet-connect",
    manifestName: "WalletConnect",
    requestGroupId,
    onSuccess: jest.fn(),
    onError,
    onCancel: jest.fn(),
  } as unknown as WalletApiDeviceIntentSignMessageRequest;
  return { request, onError };
}

function buildFeeRequest({
  manifestId = "ledger-wallet-connect",
  canEditFees = true,
  hasFeesProvided = false,
}: { manifestId?: string; canEditFees?: boolean; hasFeesProvided?: boolean } = {}) {
  const onSuccess = jest.fn();
  const onError = jest.fn();
  const request = {
    account,
    parentAccount: undefined,
    liveTx: {
      family: "evm",
      recipient: "0x111111125421ca6dc452d289314280a0f8842a65",
      ...(hasFeesProvided ? { feesStrategy: "custom" } : {}),
    },
    canEditFees,
    hasFeesProvided,
    appName: undefined,
    dependencies: undefined,
    manifestId,
    manifestName: "WalletConnect",
    onSuccess,
    onError,
  } as unknown as WalletApiDeviceIntentSignRequest;
  return { request, onSuccess, onError };
}

type SignatureQueue = UseWalletApiSignatureQueueResult<
  WalletApiDeviceIntentSignRequest,
  WalletApiDeviceIntentSignMessageRequest,
  WalletApiDeviceIntentSignRawRequest
>;

/** Calls `custom.signature.cancel` the way the Wallet API server does once it is registered. */
function callSignatureCancel(queue: SignatureQueue, params: unknown) {
  const handler = signatureCancelHandlers({ cancelSignatures: queue.cancelSignatures })[
    "custom.signature.cancel"
  ];
  // The handler only reads the request params, not the wallet context nor the other handlers.
  const [request, context, walletHandlers] = [{ params }, {}, {}] as unknown as Parameters<
    typeof handler
  >;
  return handler(request, context, walletHandlers);
}

/** Renders the queued drawers the way the Wallet API webview does. */
function SignatureQueueHost({ onQueue }: { onQueue: (queue: SignatureQueue) => void }) {
  const queue = useWalletApiSignatureQueue<
    WalletApiDeviceIntentSignRequest,
    WalletApiDeviceIntentSignMessageRequest,
    WalletApiDeviceIntentSignRawRequest
  >();
  useEffect(() => {
    onQueue(queue);
  }, [onQueue, queue]);
  const { currentSignature, closeCurrentSignature } = queue;
  return (
    <>
      {currentSignature?.type === "transaction" && (
        <TransactionSignatureDrawer
          key={currentSignature.id}
          request={currentSignature.request}
          onClose={closeCurrentSignature}
        />
      )}
      {currentSignature?.type === "rawTransaction" && (
        <RawTransactionSignatureDrawer
          key={currentSignature.id}
          request={currentSignature.request}
          onClose={closeCurrentSignature}
        />
      )}
      {currentSignature?.type === "message" && (
        <MessageSignatureDrawer
          key={currentSignature.id}
          request={currentSignature.request}
          onClose={closeCurrentSignature}
        />
      )}
    </>
  );
}

describe("WalletApiSignature feature", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExecutorProps = undefined;
  });

  it("mounts the executor for a transaction request and resolves the promise on signed", async () => {
    const onSuccess = jest.fn();
    const onClose = jest.fn();
    const transaction = {
      family: "ethereum",
      recipient: "0x111111125421ca6dc452d289314280a0f8842a65",
    };
    const request = {
      account,
      parentAccount: undefined,
      liveTx: transaction,
      appName: undefined,
      dependencies: undefined,
      manifestId: "swap-live-app",
      manifestName: "Swap",
      onSuccess,
      onError: jest.fn(),
    } as unknown as WalletApiDeviceIntentSignRequest;

    const { getByTestId } = render(
      <TransactionSignatureDrawer request={request} onClose={onClose} />,
    );

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.sourceFlow).toBe("wallet_api");
    expect(mockExecutorProps?.analyticsProperties).toEqual({
      manifestId: "swap-live-app",
      manifestName: "Swap",
    });
    // The provider terms footer relies on manifest + recipient being forwarded to the component.
    expect(mockExecutorProps?.intentComponentExtraProps).toEqual({
      manifestId: "swap-live-app",
      manifestName: "Swap",
      recipient: "0x111111125421ca6dc452d289314280a0f8842a65",
    });
    expect(mockPrepareTransaction).toHaveBeenCalledWith(
      account,
      expect.objectContaining(transaction),
    );

    const signedOperation = { operation: { id: "op-1" } };
    act(() => mockExecutorProps!.intent.onResult?.(signedOperation));
    expect(onSuccess).not.toHaveBeenCalled();

    act(() => mockExecutorProps!.onIntentJobComplete());

    expect(onSuccess).toHaveBeenCalledWith(signedOperation);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("mounts the executor for a raw transaction request and resolves the promise once the job completes", async () => {
    const onSuccess = jest.fn();
    const onClose = jest.fn();
    const request = {
      account,
      parentAccount: undefined,
      transaction: "cHNidP8BAA==",
      broadcast: true,
      appName: undefined,
      dependencies: undefined,
      manifestId: "ledger-wallet-connect",
      manifestName: "WalletConnect",
      onSuccess,
      onError: jest.fn(),
    } as unknown as WalletApiDeviceIntentSignRawRequest;

    const { getByTestId } = render(
      <RawTransactionSignatureDrawer request={request} onClose={onClose} />,
    );

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.sourceFlow).toBe("wallet_connect");
    expect(mockExecutorProps?.analyticsProperties).toEqual({
      manifestId: "ledger-wallet-connect",
      manifestName: "WalletConnect",
    });
    expect(mockExecutorProps?.intentComponentExtraProps).toEqual({
      manifestId: "ledger-wallet-connect",
      manifestName: "WalletConnect",
    });
    expect(mockExecutorProps?.intent).toMatchObject({
      input: {
        account,
        transaction: "cHNidP8BAA==",
        broadcast: true,
        manifestId: "ledger-wallet-connect",
      },
    });

    const signedOperation = { operation: { id: "op-1" }, signature: "0200000001" };
    const intent = mockExecutorProps!.intent as { onResult: (result: unknown) => void };
    act(() => intent.onResult(signedOperation));
    expect(onSuccess).not.toHaveBeenCalled();
    act(() => mockExecutorProps!.onIntentJobComplete());

    expect(onSuccess).toHaveBeenCalledWith(signedOperation);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("mounts the executor for a message request and resolves the promise on signed", async () => {
    const onSuccess = jest.fn();
    const onClose = jest.fn();
    const onCancel = jest.fn();
    const request = {
      account,
      parentAccount: undefined,
      message: { message: "hello" },
      appName: undefined,
      dependencies: undefined,
      manifestId: "swap-live-app",
      manifestName: "Swap",
      onSuccess,
      onError: jest.fn(),
      onCancel,
    } as unknown as WalletApiDeviceIntentSignMessageRequest;

    const { getByTestId } = render(<MessageSignatureDrawer request={request} onClose={onClose} />);

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.sourceFlow).toBe("wallet_api");
    expect(mockExecutorProps?.analyticsProperties).toEqual({
      manifestId: "swap-live-app",
      manifestName: "Swap",
    });

    act(() => mockExecutorProps!.intent.onResult?.("0xsig"));
    expect(onSuccess).not.toHaveBeenCalled();

    act(() => mockExecutorProps!.onIntentJobComplete());

    expect(onSuccess).toHaveBeenCalledWith("0xsig");
    expect(onClose).toHaveBeenCalledTimes(1);

    // Dismissing after a successful signature must not reject or settle a second time.
    act(() => mockExecutorProps!.onUserCancel());
    expect(onCancel).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("tracks Wallet Connect transaction requests as the wallet_connect flow", async () => {
    const request = {
      account,
      parentAccount: undefined,
      liveTx: { family: "ethereum", recipient: "0x111111125421ca6dc452d289314280a0f8842a65" },
      appName: undefined,
      dependencies: undefined,
      manifestId: "ledger-wallet-connect",
      manifestName: "WalletConnect",
      onSuccess: jest.fn(),
      onError: jest.fn(),
    } as unknown as WalletApiDeviceIntentSignRequest;

    const { getByTestId } = render(
      <TransactionSignatureDrawer request={request} onClose={jest.fn()} />,
    );

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.sourceFlow).toBe("wallet_connect");
  });

  it("tracks Wallet Connect message requests as the wallet_connect flow", async () => {
    const request = {
      account,
      parentAccount: undefined,
      message: { message: "hello" },
      appName: undefined,
      dependencies: undefined,
      manifestId: "ledger-wallet-connect",
      manifestName: "WalletConnect",
      onSuccess: jest.fn(),
      onError: jest.fn(),
      onCancel: jest.fn(),
    } as unknown as WalletApiDeviceIntentSignMessageRequest;

    const { getByTestId } = render(
      <MessageSignatureDrawer request={request} onClose={jest.fn()} />,
    );

    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.sourceFlow).toBe("wallet_connect");
  });

  describe("fee step", () => {
    it("signs a Wallet Connect transaction with the fees chosen before the device step", async () => {
      const { request, onSuccess } = buildFeeRequest();
      const onClose = jest.fn();

      const { getByTestId, queryByTestId, user } = render(
        <TransactionSignatureDrawer request={request} onClose={onClose} />,
        { overrideInitialState: withFeeSelection },
      );

      await waitFor(() => expect(getByTestId("wallet-api-fee-step")).toBeTruthy());
      expect(queryByTestId("device-intent-executor")).toBeNull();
      expect(getByTestId("wallet-api-fee-step-total")).toHaveTextContent("0.000021 ETH");

      await user.press(getByTestId("wallet-api-fee-option-fast"));
      await waitFor(() =>
        expect(mockPrepareTransaction).toHaveBeenLastCalledWith(
          expect.anything(),
          expect.objectContaining({ feesStrategy: "fast" }),
        ),
      );
      await waitFor(() => expect(getByTestId("wallet-api-fee-step-continue")).not.toBeDisabled());

      await user.press(getByTestId("wallet-api-fee-step-continue"));

      await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
      expect(mockExecutorProps?.sourceFlow).toBe("wallet_connect");
      expect(mockExecutorProps?.intent).toEqual(
        expect.objectContaining({
          input: expect.objectContaining({
            transaction: expect.objectContaining({ feesStrategy: "fast" }),
          }),
        }),
      );

      const signedOperation = { operation: { id: "op-1" } };
      act(() => {
        mockExecutorProps!.intent.onResult?.(signedOperation);
        mockExecutorProps!.onIntentJobComplete();
      });
      expect(onSuccess).toHaveBeenCalledWith(signedOperation);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("selects the live app's fees by default when it provides them", async () => {
      const { request } = buildFeeRequest({ hasFeesProvided: true });

      const { getByTestId, getByText } = render(
        <TransactionSignatureDrawer request={request} onClose={jest.fn()} />,
        { overrideInitialState: withFeeSelection },
      );

      await waitFor(() => expect(getByTestId("wallet-api-fee-step")).toBeTruthy());
      expect(getByText("Fees from WalletConnect")).toBeTruthy();
      expect(getByTestId("wallet-api-fee-option-custom")).toBeSelected();
    });

    it("rejects the request like the device step does when the fee step is closed", async () => {
      const { request, onError } = buildFeeRequest();
      const onClose = jest.fn();

      const { getByTestId, getByLabelText, user } = render(
        <TransactionSignatureDrawer request={request} onClose={onClose} />,
        { overrideInitialState: withFeeSelection },
      );

      await waitFor(() => expect(getByTestId("wallet-api-fee-step")).toBeTruthy());
      await user.press(getByLabelText(/close/i));

      await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
      expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
      expect(onClose).toHaveBeenCalled();
    });

    it("goes straight to the device for a live app outside the fee selection allowlist", async () => {
      const { request } = buildFeeRequest({ manifestId: "swap-live-app" });

      const { getByTestId, queryByTestId } = render(
        <TransactionSignatureDrawer request={request} onClose={jest.fn()} />,
        { overrideInitialState: withFeeSelection },
      );

      await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
      expect(queryByTestId("wallet-api-fee-step")).toBeNull();
    });
  });

  describe("high fees without a fee step", () => {
    beforeEach(() => {
      mockGetTransactionStatus.mockResolvedValueOnce({
        ...mockTransactionStatus,
        warnings: { feeTooHigh: new Error("FeeTooHigh") },
      });
    });

    it("opens the device step only once the user accepts the high fees", async () => {
      const { request, onError } = buildFeeRequest({ manifestId: "swap-live-app" });

      const { findByText, getByTestId, queryByTestId, user } = render(
        <TransactionSignatureDrawer request={request} onClose={jest.fn()} />,
        { overrideInitialState: withFeeSelection },
      );

      expect(
        await findByText(
          "Be careful, network fees are greater than 10% of the amount. Do you want to continue?",
        ),
      ).toBeVisible();
      expect(queryByTestId("device-intent-executor")).toBeNull();

      await user.press(getByTestId("wallet-api-high-fee-confirm"));

      await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
      expect(onError).not.toHaveBeenCalled();
    });

    it("rejects the request when the user declines the high fees", async () => {
      const { request, onError } = buildFeeRequest({ canEditFees: false, hasFeesProvided: true });
      const onClose = jest.fn();

      const { findByTestId, queryByTestId, user } = render(
        <TransactionSignatureDrawer request={request} onClose={onClose} />,
        { overrideInitialState: withFeeSelection },
      );

      await user.press(await findByTestId("wallet-api-high-fee-cancel"));

      await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
      expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
      expect(onClose).toHaveBeenCalled();
      expect(queryByTestId("device-intent-executor")).toBeNull();
    });
  });

  it("signs concurrent requests one after the other and rejects with the real signing error", async () => {
    const first = buildTransactionRequest("0xfirst");
    const second = buildTransactionRequest("0xsecond");
    let queue: SignatureQueue | undefined;
    const { getByTestId } = render(
      <SignatureQueueHost
        onQueue={latest => {
          queue = latest;
        }}
      />,
    );

    act(() => {
      queue!.enqueueTransactionSignature(first.request);
      queue!.enqueueTransactionSignature(second.request);
    });
    await waitFor(() => expect(getByTestId("device-intent-executor")).toBeTruthy());
    expect(mockExecutorProps?.intentComponentExtraProps?.recipient).toBe("0xfirst");

    const signedOperation = { operation: { id: "op-1" } };
    act(() => mockExecutorProps!.intent.onResult?.(signedOperation));
    act(() => mockExecutorProps!.onIntentJobComplete());
    expect(first.onSuccess).toHaveBeenCalledWith(signedOperation);

    await waitFor(() =>
      expect(mockExecutorProps?.intentComponentExtraProps?.recipient).toBe("0xsecond"),
    );
    const signingError = new Error("Not enough gas");
    act(() => mockExecutorProps!.onIntentJobError(signingError));
    act(() => mockExecutorProps!.onUserCancel());

    expect(second.onError).toHaveBeenCalledWith(signingError);
    expect(second.onSuccess).not.toHaveBeenCalled();
    expect(first.onError).not.toHaveBeenCalled();
    expect(queue!.currentSignature).toBeNull();
  });

  describe("custom.signature.cancel", () => {
    it("closes the shown drawer and drops the queued request of the group, keeping the others", async () => {
      const shown = buildTransactionRequest("0xshown", "topic-a");
      const queued = buildMessageRequest("topic-a");
      const otherDapp = buildTransactionRequest("0xother", "topic-b");
      let queue: SignatureQueue | undefined;
      const { getByTestId } = render(
        <SignatureQueueHost
          onQueue={latest => {
            queue = latest;
          }}
        />,
      );
      act(() => {
        queue!.enqueueTransactionSignature(shown.request);
        queue!.enqueueMessageSignature(queued.request);
        queue!.enqueueTransactionSignature(otherDapp.request);
      });
      await waitFor(() =>
        expect(mockExecutorProps?.intentComponentExtraProps?.recipient).toBe("0xshown"),
      );

      let answer: unknown;
      act(() => {
        answer = callSignatureCancel(queue!, { requestGroupId: "topic-a" });
      });

      expect(answer).toEqual({ cancelled: 2 });
      const cancelled = expect.objectContaining({ name: "SignatureRequestCancelled" });
      expect(shown.onError).toHaveBeenCalledWith(cancelled);
      expect(queued.onError).toHaveBeenCalledWith(cancelled);
      expect(shown.onSuccess).not.toHaveBeenCalled();
      expect(otherDapp.onError).not.toHaveBeenCalled();
      await waitFor(() =>
        expect(mockExecutorProps?.intentComponentExtraProps?.recipient).toBe("0xother"),
      );
      expect(getByTestId("device-intent-executor")).toBeTruthy();
      expect(queue!.currentSignature?.request).toBe(otherDapp.request);
    });

    it("never opens a request of the group that arrives once cancelled, e.g. still preparing", async () => {
      const late = buildTransactionRequest("0xlate", "topic-a");
      let queue: SignatureQueue | undefined;
      const { queryByTestId } = render(
        <SignatureQueueHost
          onQueue={latest => {
            queue = latest;
          }}
        />,
      );

      let answer: unknown;
      act(() => {
        answer = callSignatureCancel(queue!, { requestGroupId: "topic-a" });
      });
      act(() => queue!.enqueueTransactionSignature(late.request));

      expect(answer).toEqual({ cancelled: 0 });
      expect(late.onError).toHaveBeenCalledWith(
        expect.objectContaining({ name: "SignatureRequestCancelled" }),
      );
      expect(queue!.currentSignature).toBeNull();
      expect(queryByTestId("device-intent-executor")).toBeNull();
    });
  });
});
