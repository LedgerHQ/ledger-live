import { BackHandler, type HardwareBackPressEvent } from "react-native";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import type { ExecutorState } from "@features/platform-device-intent";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { emitTransactionEvent } from "@ledgerhq/transaction-observability";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Account, SignedOperation } from "@ledgerhq/types-live";
import { setModalLock } from "~/actions/appstate";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import {
  useStakePositionSignatureViewModel,
  type StakePositionSignatureProps,
} from "../useStakePositionSignatureViewModel";

jest.mock("@ledgerhq/transaction-observability", () => ({
  ...jest.requireActual("@ledgerhq/transaction-observability"),
  emitTransactionEvent: jest.fn(),
}));
jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(),
}));

const ACCOUNT = {
  type: "Account",
  id: "solana-account",
  currency: { id: "solana", family: "solana", ticker: "SOL" },
} as unknown as Account;
const TRANSACTION = { family: "solana", mode: "undelegate" } as unknown as Transaction;
const STATUS = { errors: {}, warnings: {} } as unknown as TransactionStatus;
const INITIALIZATION_INPUT = { appName: "Solana" };
const SIGNED_OPERATION = { signature: "signed", operation: { id: "op" } } as SignedOperation;
const DISCONNECTED = { type: "deviceDisconnected", device: {} } as unknown as ExecutorState;
const CONNECTING = { type: "connectingDevice" } as ExecutorState;
const INITIALIZING = {
  type: "initializingDeviceContext",
  connectionResult: {},
} as unknown as ExecutorState;
const EXECUTING = {
  type: "executingIntent",
  connectionResult: { compatDeviceName: "Lily's Ledger" },
  extractedContext: {},
} as unknown as ExecutorState;
const BEFORE_THE_INTENT = [
  ["the device connects", CONNECTING],
  ["the app opens", INITIALIZING],
  ["the device is lost", DISCONNECTED],
] as const;

function setup(overrides: Partial<StakePositionSignatureProps> = {}) {
  const props: StakePositionSignatureProps = {
    account: ACCOUNT,
    transaction: TRANSACTION,
    status: STATUS,
    action: "deactivate",
    isOpen: true,
    onSigned: jest.fn(),
    onFailed: jest.fn(),
    onCancel: jest.fn(),
    onDismissed: jest.fn(),
    ...overrides,
  };
  let currentProps = props;
  const hook = renderHook(() => useStakePositionSignatureViewModel(currentProps));
  const rerender = (next: Partial<StakePositionSignatureProps>) => {
    currentProps = { ...currentProps, ...next };
    hook.rerender({});
  };
  return { ...hook, props, rerender };
}

describe("useStakePositionSignatureViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(buildDeviceInitializationInput).mockResolvedValue(INITIALIZATION_INPUT as never);
  });

  it("should prepare the device for the staking flow of the account, and sign the transaction it opened with", async () => {
    const { result, rerender } = setup();

    await waitFor(() => expect(result.current.initializationInput).toBe(INITIALIZATION_INPUT));
    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      appRequest: { account: ACCOUNT },
      flow: "staking",
    });
    rerender({ transaction: { ...TRANSACTION, mode: "unstake" } as Transaction });
    expect(result.current.intent.input).toEqual({
      account: ACCOUNT,
      parentAccount: undefined,
      transaction: TRANSACTION,
      status: STATUS,
    });
  });

  it("should fail when the device cannot be prepared", async () => {
    const failure = new Error("no app for this currency");
    jest.mocked(buildDeviceInitializationInput).mockRejectedValueOnce(failure);
    const { props } = setup();

    await waitFor(() => expect(props.onFailed).toHaveBeenCalledWith(failure));
  });

  it("should hand the signature over once, when the job ends", () => {
    const { result, props } = setup();

    act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
    expect(props.onSigned).not.toHaveBeenCalled();
    act(() => result.current.onIntentJobComplete());
    act(() => result.current.onIntentJobComplete());

    expect(props.onSigned).toHaveBeenCalledTimes(1);
    expect(props.onSigned).toHaveBeenCalledWith(SIGNED_OPERATION);
  });

  it("should hand nothing over when the job ends without a signature", () => {
    const { result, props } = setup();

    act(() => result.current.onIntentJobComplete());

    expect(props.onSigned).not.toHaveBeenCalled();
  });

  it("should hand the signature over when the device disconnects once it signed", () => {
    const { result, props } = setup();

    act(() => result.current.onExecutorStateChanged(DISCONNECTED));
    expect(props.onSigned).not.toHaveBeenCalled();
    act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
    act(() => result.current.onExecutorStateChanged(DISCONNECTED));

    expect(props.onSigned).toHaveBeenCalledWith(SIGNED_OPERATION);
  });

  it.each([
    ["the user refuses on the device", { type: "cancelled", retry: jest.fn() } as const],
    [
      "the signature fails",
      {
        type: "error",
        error: new Error("The device answered an error"),
        retry: jest.fn(),
      } as const,
    ],
  ])("should stay on the device step when %s, for its retry", (_case, jobState) => {
    const { result, props } = setup();

    act(() => result.current.onIntentJobStateChanged(jobState));

    expect(props.onFailed).not.toHaveBeenCalled();
    expect(props.onCancel).not.toHaveBeenCalled();
    expect(props.onSigned).not.toHaveBeenCalled();
  });

  it("should sign the retry after a refusal", () => {
    const { result, props } = setup();

    act(() => result.current.onIntentJobStateChanged({ type: "cancelled", retry: jest.fn() }));
    act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
    act(() => result.current.onIntentJobComplete());

    expect(props.onSigned).toHaveBeenCalledTimes(1);
    expect(props.onSigned).toHaveBeenCalledWith(SIGNED_OPERATION);
    expect(props.onFailed).not.toHaveBeenCalled();
  });

  it("should hand the signature over once when the device disconnects after the job ended", () => {
    const { result, props } = setup();

    act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
    act(() => result.current.onIntentJobComplete());
    act(() => result.current.onExecutorStateChanged(DISCONNECTED));

    expect(props.onSigned).toHaveBeenCalledTimes(1);
    expect(props.onFailed).not.toHaveBeenCalled();
  });

  describe("a request that closes before the signature is handed over", () => {
    it("should hand nothing over when the job ends after the request closed", () => {
      const { result, props, rerender } = setup();

      rerender({ isOpen: false });
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
      act(() => result.current.onIntentJobComplete());

      expect(props.onSigned).not.toHaveBeenCalled();
    });

    it("should hand nothing over when the device disconnects with the signature after the request closed", () => {
      const { result, props, rerender } = setup();
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));

      rerender({ isOpen: false });
      act(() => result.current.onExecutorStateChanged(DISCONNECTED));

      expect(props.onSigned).not.toHaveBeenCalled();
    });

    it("should cancel the unsigned intent", () => {
      const { result, rerender } = setup();
      expect(result.current.cancelIntentRequestId).toBeUndefined();

      rerender({ isOpen: false });

      expect(result.current.cancelIntentRequestId).toBeDefined();
    });

    it("should keep the intent of a signature that was handed over", () => {
      const { result, props, rerender } = setup();
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
      act(() => result.current.onIntentJobComplete());

      rerender({ isOpen: false });

      expect(props.onSigned).toHaveBeenCalledTimes(1);
      expect(result.current.cancelIntentRequestId).toBeUndefined();
    });

    it.each(BEFORE_THE_INTENT)(
      "should stop the executor, which ignores a cancel before it runs the intent, while %s",
      (_case, executorState) => {
        const { result, rerender } = setup();
        act(() => result.current.onExecutorStateChanged(executorState));

        rerender({ isOpen: false });

        expect(result.current.isExecutorEnabled).toBe(false);
      },
    );

    it("should keep the executor, which cancels the intent it runs, while the intent runs", () => {
      const { result, rerender } = setup();
      act(() => result.current.onExecutorStateChanged(EXECUTING));

      rerender({ isOpen: false });

      expect(result.current.isExecutorEnabled).toBe(true);
      expect(result.current.cancelIntentRequestId).toBeDefined();
    });
  });

  describe("a device step the user leaves", () => {
    it("should hand nothing over when the job ends after the user left", () => {
      const { result, props } = setup();

      act(() => result.current.onUserCancel());
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
      act(() => result.current.onIntentJobComplete());

      expect(props.onCancel).toHaveBeenCalledTimes(1);
      expect(props.onSigned).not.toHaveBeenCalled();
    });

    it("should cancel the unsigned intent", () => {
      const { result } = setup();
      expect(result.current.cancelIntentRequestId).toBeUndefined();

      act(() => result.current.onUserCancel());

      expect(result.current.cancelIntentRequestId).toBeDefined();
    });

    it("should not cancel the intent of a signature that is in hand", () => {
      const { result } = setup();
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));

      act(() => result.current.onUserCancel());

      expect(result.current.cancelIntentRequestId).toBeUndefined();
    });

    it.each(BEFORE_THE_INTENT)(
      "should stop the executor, which ignores a cancel before it runs the intent, while %s",
      (_case, executorState) => {
        const { result } = setup();
        act(() => result.current.onExecutorStateChanged(executorState));

        act(() => result.current.onUserCancel());

        expect(result.current.isExecutorEnabled).toBe(false);
      },
    );

    it("should keep the executor, which cancels the intent it runs, while the intent runs", () => {
      const { result } = setup();
      act(() => result.current.onExecutorStateChanged(EXECUTING));

      act(() => result.current.onUserCancel());

      expect(result.current.isExecutorEnabled).toBe(true);
      expect(result.current.cancelIntentRequestId).toBeDefined();
    });
  });

  describe("the executor when the device disconnects", () => {
    it("should stay, for its reconnect and its retry, while nothing is signed", () => {
      const { result } = setup();

      act(() => result.current.onExecutorStateChanged(DISCONNECTED));

      expect(result.current.isExecutorEnabled).toBe(true);
    });

    it("should stop once the signature is handed over, so it cannot offer to sign again", () => {
      const { result } = setup();
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
      act(() => result.current.onIntentJobComplete());
      expect(result.current.isExecutorEnabled).toBe(true);

      act(() => result.current.onExecutorStateChanged(DISCONNECTED));

      expect(result.current.isExecutorEnabled).toBe(false);
    });

    it("should stop when the device takes the signature away before the job ends", () => {
      const { result, props } = setup();
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));

      act(() => result.current.onExecutorStateChanged(DISCONNECTED));

      expect(props.onSigned).toHaveBeenCalledWith(SIGNED_OPERATION);
      expect(result.current.isExecutorEnabled).toBe(false);
    });

    it("should stop once the user left the device step", () => {
      const { result } = setup();
      act(() => result.current.onUserCancel());

      act(() => result.current.onExecutorStateChanged(DISCONNECTED));

      expect(result.current.isExecutorEnabled).toBe(false);
    });
  });

  describe("the Android back", () => {
    const backSpies: Array<Pick<jest.SpyInstance, "mockRestore">> = [];
    const backPressEvent: HardwareBackPressEvent = { type: "hardwareBackPress", timeStamp: 0 };
    // As the app dispatches it: the listener registered last answers first, and the press stops
    // at the first one that consumes it. The screen behind registered before the hook.
    function setupBackPress() {
      const listeners: Array<Parameters<typeof BackHandler.addEventListener>[1]> = [];
      backSpies.push(
        jest.spyOn(BackHandler, "addEventListener").mockImplementation((event, listener) => {
          if (event === "hardwareBackPress") listeners.push(listener);
          return {
            remove: () => listeners.splice(listeners.indexOf(listener), 1),
          } as unknown as ReturnType<typeof BackHandler.addEventListener>;
        }),
      );
      const screenBehind = jest.fn(() => true);
      BackHandler.addEventListener("hardwareBackPress", screenBehind);
      const press = () =>
        act(() => {
          for (const listener of [...listeners].reverse()) if (listener(backPressEvent)) return;
        });
      return { screenBehind, press };
    }

    afterEach(() => {
      for (const spy of backSpies.splice(0)) spy.mockRestore();
    });

    it("should reach the screen behind while the device sheet is not presented", () => {
      const { screenBehind, press } = setupBackPress();
      const { props } = setup();

      press();

      expect(screenBehind).toHaveBeenCalledTimes(1);
      expect(props.onCancel).not.toHaveBeenCalled();
    });

    it("should leave the device step, not the screen behind, while the user is choosing a device", () => {
      const { screenBehind, press } = setupBackPress();
      const { result, props } = setup();
      act(() => result.current.onDeviceSheetOpened());

      press();

      expect(props.onCancel).toHaveBeenCalledTimes(1);
      expect(screenBehind).not.toHaveBeenCalled();
    });

    it.each([
      ["the user refused on the device", { type: "cancelled", retry: jest.fn() } as const],
      [
        "the signature failed",
        {
          type: "error",
          error: new Error("The device answered an error"),
          retry: jest.fn(),
        } as const,
      ],
    ])("should leave the device step, not the screen behind, when %s", (_case, jobState) => {
      const { screenBehind, press } = setupBackPress();
      const { result, props } = setup();
      act(() => result.current.onDeviceSheetOpened());
      act(() => result.current.onIntentJobStateChanged(jobState));

      press();

      expect(props.onCancel).toHaveBeenCalledTimes(1);
      expect(screenBehind).not.toHaveBeenCalled();
    });

    it("should leave nothing, and not reach the screen behind, while the device locks the sheets", () => {
      const { screenBehind, press } = setupBackPress();
      const { result, props, store } = setup();
      act(() => result.current.onDeviceSheetOpened());
      act(() => {
        store.dispatch(setModalLock(true));
      });

      press();

      expect(props.onCancel).not.toHaveBeenCalled();
      expect(screenBehind).not.toHaveBeenCalled();
    });

    it("should leave nothing, and not reach the screen behind, once the signature is in hand", () => {
      const { screenBehind, press } = setupBackPress();
      const { result, props } = setup();
      act(() => result.current.onDeviceSheetOpened());
      act(() => result.current.intent.onResult?.(SIGNED_OPERATION));

      press();

      expect(props.onCancel).not.toHaveBeenCalled();
      expect(screenBehind).not.toHaveBeenCalled();
    });

    it("should leave nothing, and not reach the screen behind, while the sheet hides after the request closed", () => {
      const { screenBehind, press } = setupBackPress();
      const { result, props, rerender } = setup();
      act(() => result.current.onDeviceSheetOpened());
      rerender({ isOpen: false });

      press();

      expect(props.onCancel).not.toHaveBeenCalled();
      expect(screenBehind).not.toHaveBeenCalled();
    });

    it("should reach the screen behind again once the device sheet has been dismissed", () => {
      const { screenBehind, press } = setupBackPress();
      const { result, props } = setup();
      act(() => result.current.onDeviceSheetOpened());
      act(() => result.current.onDismissed());

      press();

      expect(props.onDismissed).toHaveBeenCalledTimes(1);
      expect(screenBehind).toHaveBeenCalledTimes(1);
      expect(props.onCancel).not.toHaveBeenCalled();
    });
  });

  describe("the sign attempt", () => {
    const PENDING = { type: "pending", deviceModelId: DeviceModelId.europa } as const;
    const PROMPTED = {
      type: "device-signature-requested",
      deviceModelId: DeviceModelId.europa,
    } as const;

    it("should report an attempt the user leaves while the device waits for them as abandoned", () => {
      const { result, unmount } = setup();
      act(() => result.current.onIntentJobStateChanged(PENDING));
      act(() => result.current.onIntentJobStateChanged(PROMPTED));

      unmount();

      expect(emitTransactionEvent).toHaveBeenCalledTimes(1);
      expect(emitTransactionEvent).toHaveBeenCalledWith(
        expect.objectContaining({ status: "failure", abandoned: true, operationalOnly: false }),
      );
    });

    it("should report an attempt the user leaves before the device asked for anything as operational only", () => {
      const { result, unmount } = setup();
      act(() => result.current.onIntentJobStateChanged(PENDING));

      unmount();

      expect(emitTransactionEvent).toHaveBeenCalledWith(
        expect.objectContaining({ abandoned: true, operationalOnly: true }),
      );
    });

    it.each([
      ["a refusal", { type: "cancelled", retry: jest.fn() } as const],
      [
        "a failed signature",
        { type: "error", error: new Error("The device answered an error"), retry: jest.fn() },
      ],
    ] as const)("should not report %s as an abandoned attempt", (_case, settled) => {
      const { result, unmount } = setup();
      act(() => result.current.onIntentJobStateChanged(PENDING));
      act(() => result.current.onIntentJobStateChanged(PROMPTED));
      act(() => result.current.onIntentJobStateChanged(settled));

      unmount();

      expect(emitTransactionEvent).not.toHaveBeenCalled();
    });

    it("should report the retry of a refusal that the user leaves as a new, abandoned attempt", () => {
      const { result, unmount } = setup();
      act(() => result.current.onIntentJobStateChanged(PENDING));
      act(() => result.current.onIntentJobStateChanged({ type: "cancelled", retry: jest.fn() }));
      act(() => result.current.onIntentJobStateChanged(PENDING));

      unmount();

      expect(emitTransactionEvent).toHaveBeenCalledTimes(1);
      expect(emitTransactionEvent).toHaveBeenCalledWith(
        expect.objectContaining({ abandoned: true }),
      );
    });
  });

  it("should name the device the executor connects to", () => {
    const { result } = setup();

    act(() =>
      result.current.onExecutorStateChanged({
        type: "executingIntent",
        connectionResult: { compatDeviceName: "Lily's Ledger" },
      } as unknown as ExecutorState),
    );

    expect(result.current.extraProps).toEqual({
      deviceName: "Lily's Ledger",
      action: "deactivate",
    });
  });

  it("should name the exit being signed", () => {
    const { result } = setup({ action: "withdraw" });

    expect(result.current.extraProps).toEqual({ deviceName: "", action: "withdraw" });
  });

  it("should cancel only while nothing is signed", () => {
    const { result, props } = setup();

    act(() => result.current.onUserCancel());
    expect(props.onCancel).toHaveBeenCalledTimes(1);
    act(() => result.current.intent.onResult?.(SIGNED_OPERATION));
    act(() => result.current.onUserCancel());

    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a refusal", { type: "cancelled", retry: jest.fn() } as const],
    [
      "a failed signature",
      {
        type: "error",
        error: new Error("The device answered an error"),
        retry: jest.fn(),
      } as const,
    ],
  ])(
    "should cancel on the close that follows %s, which leaves the device step",
    (_case, jobState) => {
      const { result, props } = setup();

      act(() => result.current.onIntentJobStateChanged(jobState));
      act(() => result.current.onUserCancel());

      expect(props.onCancel).toHaveBeenCalledTimes(1);
      expect(props.onFailed).not.toHaveBeenCalled();
    },
  );

  it("should not cancel on the close that follows a device step that could not start", async () => {
    jest.mocked(buildDeviceInitializationInput).mockRejectedValueOnce(new Error("no app"));
    const { result, props } = setup();
    await waitFor(() => expect(props.onFailed).toHaveBeenCalledTimes(1));

    act(() => result.current.onUserCancel());

    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it("should not cancel when its sheet closes because the step is over", () => {
    const { result, props, rerender } = setup();

    rerender({ isOpen: false });
    act(() => result.current.onUserCancel());

    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it("should be dismissed at once when closed before the executor showed", () => {
    jest.mocked(buildDeviceInitializationInput).mockReturnValueOnce(new Promise(() => undefined));
    const { props, rerender } = setup();
    expect(props.onDismissed).not.toHaveBeenCalled();

    rerender({ isOpen: false });

    expect(props.onDismissed).toHaveBeenCalledTimes(1);
  });

  it("should wait for its sheet to animate out once the executor showed", async () => {
    const { result, props, rerender } = setup();
    await waitFor(() => expect(result.current.initializationInput).toBe(INITIALIZATION_INPUT));

    rerender({ isOpen: false });

    expect(result.current.isOpen).toBe(false);
    expect(props.onDismissed).not.toHaveBeenCalled();
  });
});
