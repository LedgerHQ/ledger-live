import { act, renderHook, waitFor } from "@tests/test-renderer";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import type { SignedOperation } from "@ledgerhq/types-live";
import { createIntent } from "@features/platform-device-intent";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import { useTransactionSignatureDrawerViewModel } from "./useTransactionSignatureDrawerViewModel";
import type { WalletApiDeviceIntentSignRequest } from "./types";
import { useDeviceIntentFeeSelectionEnabled } from "../../hooks/useDeviceIntentSignEnabled";
import { getSendUiConfig } from "@ledgerhq/live-common/flows/send/uiConfig";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";

jest.mock("@features/platform-device-intent", () => ({
  createIntent: jest.fn(
    (_definition: unknown, input: unknown, listeners?: Record<string, unknown>) => ({
      uuid: "intent-1",
      input,
      ...listeners,
    }),
  ),
}));

const mockCreateTransaction = jest.fn(() => ({ family: "ethereum" }));
const mockUpdateTransaction = jest.fn(
  (tx: Record<string, unknown>, patch: Record<string, unknown>) => ({
    ...tx,
    ...patch,
  }),
);
const mockPrepareTransaction = jest.fn((_account: unknown, tx: unknown) => Promise.resolve(tx));
type MockTransactionStatus = {
  errors: Record<string, Error | undefined>;
  warnings: Record<string, Error>;
};
const mockGetTransactionStatus = jest.fn((): Promise<MockTransactionStatus> =>
  Promise.resolve({ errors: {}, warnings: {} }),
);
jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  getAccountBridge: jest.fn(() =>
    Promise.resolve({
      createTransaction: mockCreateTransaction,
      updateTransaction: mockUpdateTransaction,
      prepareTransaction: mockPrepareTransaction,
      getTransactionStatus: mockGetTransactionStatus,
    }),
  ),
}));

jest.mock("@ledgerhq/live-common/device-action/utils", () => ({
  FlowName: { unknown: "unknown" },
}));

jest.mock("@ledgerhq/live-common/hw/actions/app", () => ({
  dependenciesToAppRequests: jest.fn((deps?: string[]) =>
    (deps ?? []).map(appName => ({ appName })),
  ),
}));

jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(() => Promise.resolve({ appName: "Ethereum" })),
}));

jest.mock("./intentDefinition", () => ({
  signTransactionIntentPlatformDefinition: { label: "Sign transaction" },
}));

jest.mock("../../hooks/useDeviceIntentSignEnabled", () => ({
  useDeviceIntentFeeSelectionEnabled: jest.fn(() => false),
}));

jest.mock("@ledgerhq/live-common/flows/send/uiConfig", () => ({
  getSendUiConfig: jest.fn(() => ({ hasFeePresets: true, hasCustomFees: true })),
}));

const mockedGetSendUiConfig = jest.mocked(getSendUiConfig);
const mockedGetAccountBridge = jest.mocked(getAccountBridge);
const mockedBuildInput = jest.mocked(buildDeviceInitializationInput);
const mockedCreateIntent = jest.mocked(createIntent);
const mockedFeeSelectionEnabled = jest.mocked(useDeviceIntentFeeSelectionEnabled);

const account = {
  id: "js:2:ethereum:0xabc:",
  type: "Account",
  currency: { name: "Ethereum" },
};
const signedOperation = { operation: { id: "op-1" } } as unknown as SignedOperation;

function setup(overrides?: {
  onSuccess?: jest.Mock;
  onError?: jest.Mock;
  onClose?: jest.Mock;
  canEditFees?: boolean;
  hasFeesProvided?: boolean;
}) {
  const onSuccess = overrides?.onSuccess ?? jest.fn();
  const onError = overrides?.onError ?? jest.fn();
  const onClose = overrides?.onClose ?? jest.fn();

  const request = {
    account,
    parentAccount: undefined,
    liveTx: { family: "ethereum" },
    canEditFees: overrides?.canEditFees ?? false,
    hasFeesProvided: overrides?.hasFeesProvided ?? false,
    appName: undefined,
    dependencies: undefined,
    manifestId: "swap-live-app",
    manifestName: "Swap",
    onSuccess,
    onError,
  } as unknown as WalletApiDeviceIntentSignRequest;

  const utils = renderHook(() => useTransactionSignatureDrawerViewModel({ request, onClose }));
  return { ...utils, onSuccess, onError, onClose };
}

describe("useTransactionSignatureDrawerViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("builds the device initialization input and the signature intent", async () => {
    const { result } = setup();

    await waitFor(() =>
      expect(result.current.deviceInitializationInput).toEqual({ appName: "Ethereum" }),
    );

    expect(mockPrepareTransaction).toHaveBeenCalledWith(
      account,
      expect.objectContaining({ family: "ethereum" }),
    );
    expect(mockedBuildInput).toHaveBeenCalledWith(
      expect.objectContaining({
        appRequest: expect.objectContaining({ account }),
        flow: "unknown",
      }),
    );
    expect(mockedCreateIntent).toHaveBeenCalledWith(
      { label: "Sign transaction" },
      expect.objectContaining({
        account,
        transaction: expect.objectContaining({ family: "ethereum" }),
      }),
      { onResult: expect.any(Function) },
    );
    expect(result.current.signatureIntent).toMatchObject({ uuid: "intent-1" });
  });

  it("rejects and closes when getTransactionStatus reports a blocking error", async () => {
    const statusError = new Error("AddressesSanctionedError");
    mockGetTransactionStatus.mockResolvedValueOnce({
      errors: { amount: undefined, recipient: statusError },
      warnings: {},
    });
    const { result, onError, onClose } = setup();

    await waitFor(() => expect(onError).toHaveBeenCalledWith(statusError));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(result.current.signatureIntent).toBeNull();
  });

  it("defers success until onIntentJobComplete after the signed result is reported", async () => {
    const { result, onSuccess, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.signatureIntent?.onResult?.(signedOperation);
    });

    expect(onSuccess).not.toHaveBeenCalled();

    act(() => {
      result.current.onIntentJobComplete();
    });

    expect(onSuccess).toHaveBeenCalledWith(signedOperation);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("rejects with UserRefusedOnDevice and closes when the user dismisses before signing", async () => {
    const { result, onError, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.onUserCancel();
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("settles success on cancel when a signed result was already stored and the job terminated", async () => {
    const { result, onSuccess, onError, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.signatureIntent?.onResult?.(signedOperation);
      result.current.onIntentJobError(new Error("Transport cleanup failed"));
    });
    act(() => {
      result.current.onUserCancel();
    });

    expect(onSuccess).toHaveBeenCalledWith(signedOperation);
    expect(onError).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("rejects with the executor failure when the user closes a failed connection", async () => {
    const { result, onError, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.onUserCancel({ failureType: "WrongDeviceForAccount", countsAsFailure: true });
    });

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ name: "WrongDeviceForAccount" }),
    );
    expect(onError.mock.calls[0][0]).not.toBeInstanceOf(UserRefusedOnDevice);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("rejects and closes when building the device initialization input fails", async () => {
    const failure = new Error("build failed");
    mockedBuildInput.mockRejectedValueOnce(failure);

    const { onError, onClose } = setup();

    await waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("rejects with the signing error when the user closes the error screen", async () => {
    const { result, onError, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());
    const signingError = new Error("Not enough gas");

    act(() => {
      result.current.onIntentJobError(signingError);
    });
    expect(onError).not.toHaveBeenCalled();

    act(() => {
      result.current.onUserCancel();
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(signingError);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("forgets the signing error once a retried attempt runs", async () => {
    const { result, onError } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.onIntentJobError(new Error("Not enough gas"));
    });
    act(() => {
      result.current.onIntentJobStateChanged({
        type: "pending",
        deviceModelId: "stax",
      } as unknown as Parameters<typeof result.current.onIntentJobStateChanged>[0]);
    });
    act(() => {
      result.current.onUserCancel();
    });

    expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
  });

  it("settles the request only once", async () => {
    const { result, onSuccess, onError, onClose } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

    act(() => {
      result.current.signatureIntent?.onResult?.(signedOperation);
      result.current.signatureIntent?.onResult?.(signedOperation);
      result.current.onIntentJobComplete();
      result.current.onUserCancel();
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each(["connectingDevice", "initializingDeviceContext"] as const)(
    "rejects with UserRefusedOnDevice when closed on %s after a failed attempt, before the next job state",
    async executorStateType => {
      const { result, onError } = setup();
      await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

      act(() => {
        result.current.onIntentJobError(new Error("Device disconnected"));
      });
      act(() => {
        result.current.onExecutorStateChanged({
          type: executorStateType,
        } as Parameters<typeof result.current.onExecutorStateChanged>[0]);
      });
      act(() => {
        result.current.onUserCancel();
      });

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
    },
  );

  describe("fee step", () => {
    beforeEach(() => {
      mockedFeeSelectionEnabled.mockReturnValue(true);
    });

    afterEach(() => {
      mockedFeeSelectionEnabled.mockReturnValue(false);
    });

    it("starts on the fee step and leaves the preparation to it", async () => {
      const { result } = setup({ canEditFees: true, hasFeesProvided: true });
      await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

      expect(result.current.isDeviceStep).toBe(false);
      expect(result.current.feeStep).toEqual(
        expect.objectContaining({
          isOpen: true,
          hasFeesProvided: true,
          sourceFlow: "wallet_api",
          transaction: { family: "ethereum" },
        }),
      );
      expect(result.current.signatureIntent).toBeNull();
      expect(mockPrepareTransaction).not.toHaveBeenCalled();
    });

    it("signs the transaction prepared with the chosen fees", async () => {
      const { result } = setup({ canEditFees: true });
      await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());
      const feeTransaction = { family: "ethereum", feesStrategy: "fast" };

      act(() => {
        result.current.feeStep!.onConfirm(
          feeTransaction as unknown as Parameters<
            NonNullable<typeof result.current.feeStep>["onConfirm"]
          >[0],
        );
      });

      expect(result.current.isDeviceStep).toBe(true);
      expect(result.current.feeStep?.isOpen).toBe(false);
      await waitFor(() =>
        expect(result.current.signatureIntent).toMatchObject({ uuid: "intent-1" }),
      );
      expect(mockedCreateIntent).toHaveBeenCalledWith(
        { label: "Sign transaction" },
        expect.objectContaining({ transaction: feeTransaction }),
        { onResult: expect.any(Function) },
      );
      expect(mockPrepareTransaction).not.toHaveBeenCalled();
    });

    it("rejects with UserRefusedOnDevice and closes when the fee step is closed", async () => {
      const { result, onError, onClose } = setup({ canEditFees: true });
      await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

      act(() => {
        result.current.feeStep!.onReject();
      });

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("ignores the fee sheet close that follows the fee confirmation", async () => {
      const { result, onError, onClose } = setup({ canEditFees: true });
      await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());
      const { onConfirm, onReject } = result.current.feeStep!;

      act(() => {
        onConfirm({
          family: "ethereum",
        } as unknown as Parameters<typeof onConfirm>[0]);
      });
      act(() => {
        onReject();
      });

      expect(onError).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("unmounts the fee sheet once it is hidden", async () => {
      const { result } = setup({ canEditFees: true });
      await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());

      act(() => {
        result.current.feeStep!.onConfirm({
          family: "ethereum",
        } as unknown as Parameters<NonNullable<typeof result.current.feeStep>["onConfirm"]>[0]);
      });
      act(() => {
        result.current.feeStep!.onHidden();
      });

      expect(result.current.feeStep).toBeNull();
      await waitFor(() =>
        expect(result.current.signatureIntent).toMatchObject({ uuid: "intent-1" }),
      );
    });

    it("keeps the live app's fees without a fee step when the fees cannot be edited", async () => {
      const { result } = setup({ canEditFees: false, hasFeesProvided: true });
      await waitFor(() => expect(result.current.signatureIntent).not.toBeNull());

      expect(result.current.feeStep).toBeNull();
      expect(result.current.isDeviceStep).toBe(true);
      expect(mockPrepareTransaction).toHaveBeenCalledWith(account, { family: "ethereum" });
    });

    it("has no fee step when the network exposes no fee choice", async () => {
      mockedGetSendUiConfig.mockReturnValueOnce({
        hasFeePresets: false,
        hasCustomFees: false,
      } as ReturnType<typeof getSendUiConfig>);
      const { result } = setup({ canEditFees: true });
      await waitFor(() => expect(result.current.signatureIntent).not.toBeNull());

      expect(result.current.feeStep).toBeNull();
      expect(result.current.isDeviceStep).toBe(true);
    });

    it("rejects and closes without opening the fee sheet when the account bridge fails to load", async () => {
      const failure = new Error("bridge failed");
      mockedGetAccountBridge.mockRejectedValueOnce(failure);

      const { result, onError, onClose } = setup({ canEditFees: true });

      await waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(result.current.feeStep).toBeNull();
    });

    it("has no fee step when the fee choices of the account cannot be resolved", async () => {
      mockedGetSendUiConfig.mockImplementation(() => {
        throw new Error("unexpected account shape");
      });
      try {
        const { result } = setup({ canEditFees: true });
        await waitFor(() => expect(result.current.signatureIntent).not.toBeNull());

        expect(result.current.feeStep).toBeNull();
        expect(result.current.isDeviceStep).toBe(true);
      } finally {
        mockedGetSendUiConfig.mockImplementation(
          () =>
            ({ hasFeePresets: true, hasCustomFees: true }) as ReturnType<typeof getSendUiConfig>,
        );
      }
    });

    it("has no fee step for a live app outside the fee selection allowlist", async () => {
      mockedFeeSelectionEnabled.mockReturnValue(false);
      const { result } = setup({ canEditFees: true });
      await waitFor(() => expect(result.current.signatureIntent).not.toBeNull());

      expect(result.current.feeStep).toBeNull();
    });
  });

  describe("high fee confirmation", () => {
    beforeEach(() => {
      mockGetTransactionStatus.mockResolvedValueOnce({
        errors: {},
        warnings: { feeTooHigh: new Error("FeeTooHigh") },
      });
    });

    it("waits for the user to accept high fees before the device step", async () => {
      const { result, onError } = setup();
      await waitFor(() => expect(result.current.highFeeStep?.isOpen).toBe(true));

      expect(result.current.isDeviceStep).toBe(false);
      expect(result.current.signatureIntent).toBeNull();

      act(() => {
        result.current.highFeeStep!.onConfirm();
      });

      await waitFor(() =>
        expect(result.current.signatureIntent).toMatchObject({ uuid: "intent-1" }),
      );
      expect(result.current.isDeviceStep).toBe(true);
      expect(result.current.highFeeStep?.isOpen).toBe(false);
      expect(onError).not.toHaveBeenCalled();
    });

    it("rejects with UserRefusedOnDevice and closes when the user declines high fees", async () => {
      const { result, onError, onClose } = setup();
      await waitFor(() => expect(result.current.highFeeStep?.isOpen).toBe(true));

      act(() => {
        result.current.highFeeStep!.onReject();
      });

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toBeInstanceOf(UserRefusedOnDevice);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(result.current.signatureIntent).toBeNull();
    });

    it("ignores the sheet close that follows the confirmation", async () => {
      const { result, onError, onClose } = setup();
      await waitFor(() => expect(result.current.highFeeStep?.isOpen).toBe(true));
      const { onConfirm, onReject, onHidden } = result.current.highFeeStep!;

      act(() => {
        onConfirm();
      });
      act(() => {
        onReject();
        onHidden();
      });

      await waitFor(() => expect(result.current.signatureIntent).not.toBeNull());
      expect(result.current.highFeeStep).toBeNull();
      expect(onError).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it("goes straight to the device step when the fees are not high", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.signatureIntent).not.toBeNull());

    expect(result.current.highFeeStep).toBeNull();
    expect(result.current.isDeviceStep).toBe(true);
  });

  it("keeps the signing error while the executor shows its error screens", async () => {
    const { result, onError } = setup();
    await waitFor(() => expect(result.current.deviceInitializationInput).not.toBeNull());
    const signingError = new Error("Device disconnected");

    act(() => {
      result.current.onIntentJobError(signingError);
    });
    act(() => {
      result.current.onExecutorStateChanged({
        type: "executingIntentError",
      } as Parameters<typeof result.current.onExecutorStateChanged>[0]);
    });
    act(() => {
      result.current.onUserCancel();
    });

    expect(onError).toHaveBeenCalledWith(signingError);
  });
});
