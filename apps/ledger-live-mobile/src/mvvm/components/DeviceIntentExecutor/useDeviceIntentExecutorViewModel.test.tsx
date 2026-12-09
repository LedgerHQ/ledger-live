import { track, resetTrackingPages, setTrackingSource } from "@shared/analytics";
import { act, renderHook } from "@tests/test-renderer";
import {
  SetIntentDuringExecutionError,
  type DeviceConnectionResult,
  type DeviceExtractedContext,
  type DeviceIntentExecutorProps,
  type ExecutorState,
} from "@features/platform-device-intent";
import { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { useKeepScreenAwake } from "~/hooks/useKeepScreenAwake";
import type { InitializerConfig } from "./ContextInitializer";
import type { InitializationInput } from "./types";
import { useDeviceIntentExecutorViewModel } from "./useDeviceIntentExecutorViewModel";

jest.mock("~/hooks/useKeepScreenAwake", () => ({
  useKeepScreenAwake: jest.fn(),
}));

const mockedTrack = jest.mocked(track);
const mockedUseKeepScreenAwake = jest.mocked(useKeepScreenAwake);

const layerABaseProperties = {
  deviceUxV2: true,
};

type Props = DeviceIntentExecutorProps<unknown, unknown, unknown, InitializationInput> & {
  initializerConfig?: InitializerConfig;
  sourceFlow: "swap";
  analyticsProperties?: Record<string, string | number | boolean | undefined>;
};

function makeProps(overrides: Partial<Props> = {}): Props {
  return {
    deviceConnectionParams: {} as Props["deviceConnectionParams"],
    deviceInitializationInput: {} as InitializationInput,
    onExecutorStateChanged: jest.fn(),
    intent: {} as Props["intent"],
    intentComponentExtraProps: undefined,
    onIntentJobStateChanged: jest.fn(),
    onIntentJobComplete: jest.fn(),
    onIntentJobError: jest.fn(),
    enabled: true,
    onUserCancel: jest.fn(),
    cancelIntentRequestId: undefined,
    sourceFlow: "swap",
    ...overrides,
  };
}

function renderViewModel(initialProps?: Partial<Props>) {
  let props = makeProps(initialProps);
  const { result, rerender, unmount } = renderHook(() => useDeviceIntentExecutorViewModel(props));
  const rerenderWithProps = (overrides: Partial<Props>) => {
    props = { ...props, ...overrides };
    rerender(undefined);
  };

  return { result, rerender, rerenderWithProps, unmount, props };
}

// Builds the minimum DeviceConnectionResult shape that the VM reads from.
// `useDeviceIntentExecutorViewModel.mapConnectionResult` only uses
// `connectedDevice.modelId` (DMK id) and `connectedDevice.type`.
function makeConnectionResult(
  overrides: Partial<DeviceConnectionResult["connectedDevice"]> = {},
): DeviceConnectionResult {
  return {
    connectedDevice: {
      modelId: DMKDeviceModelId.STAX,
      type: "BLE",
      ...overrides,
    },
  } as DeviceConnectionResult;
}

const TEST_EXTRACTED_CONTEXT = {} as DeviceExtractedContext;

function executingIntentState(
  connectionResult: DeviceConnectionResult = makeConnectionResult(),
): ExecutorState {
  return {
    type: "executingIntent",
    connectionResult,
    extractedContext: TEST_EXTRACTED_CONTEXT,
  };
}

describe("useDeviceIntentExecutorViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setTrackingSource("Connect Device - Connecting");
  });

  afterEach(resetTrackingPages);

  describe("GIVEN the ViewModel mounts", () => {
    it("WHEN the hook renders again THEN it fires deviceflow_started exactly once with the sourceFlow", () => {
      // WHEN
      const { rerender } = renderViewModel();
      rerender(undefined);

      // THEN
      const startedCalls = mockedTrack.mock.calls.filter(
        ([eventName]) => eventName === "deviceflow_started",
      );
      expect(startedCalls).toHaveLength(1);
      expect(startedCalls[0]).toEqual([
        "deviceflow_started",
        { ...layerABaseProperties, sourceFlow: "swap" },
      ]);
    });

    it("WHEN the executor is disabled THEN it does not fire deviceflow_started", () => {
      // WHEN
      renderViewModel({ enabled: false });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalledWith("deviceflow_started", expect.anything());
    });
  });

  describe("GIVEN a disabled ViewModel", () => {
    it("WHEN the executor is enabled THEN it fires deviceflow_started", () => {
      // GIVEN
      const { rerenderWithProps } = renderViewModel({ enabled: false });
      mockedTrack.mockClear();

      // WHEN
      rerenderWithProps({ enabled: true });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_started", {
        ...layerABaseProperties,
        sourceFlow: "swap",
      });
    });
  });

  describe("GIVEN the executor reaches executingIntent for the first time", () => {
    it("WHEN the connection result is BLE THEN it fires app_ready THEN deviceflow_completed with the data carried by the state", () => {
      // GIVEN
      const { result } = renderViewModel();
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(
          executingIntentState(
            makeConnectionResult({ modelId: DMKDeviceModelId.STAX, type: "BLE" }),
          ),
        );
      });

      // THEN
      expect(mockedTrack).toHaveBeenNthCalledWith(1, "app_ready", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.stax,
      });
      expect(mockedTrack).toHaveBeenNthCalledWith(2, "deviceflow_completed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.stax,
        transport: "ble",
      });
    });

    it("WHEN the connection result is USB THEN deviceflow_completed reports transport: usb", () => {
      // GIVEN
      const { result } = renderViewModel();
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(
          executingIntentState(
            makeConnectionResult({ modelId: DMKDeviceModelId.NANO_X, type: "USB" }),
          ),
        );
      });

      // THEN
      expect(mockedTrack).toHaveBeenNthCalledWith(1, "app_ready", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.nanoX,
      });
      expect(mockedTrack).toHaveBeenNthCalledWith(2, "deviceflow_completed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.nanoX,
        transport: "usb",
      });
    });

    it("THEN it forwards the executor state to the original onExecutorStateChanged", () => {
      // GIVEN
      const onExecutorStateChanged = jest.fn();
      const { result } = renderViewModel({ onExecutorStateChanged });
      const state = executingIntentState();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(state);
      });

      // THEN
      expect(onExecutorStateChanged).toHaveBeenCalledWith(state);
    });
  });

  describe("GIVEN the executor enters executingIntent a second time", () => {
    it("THEN it does not re-fire app_ready / deviceflow_completed", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalled();
    });
  });

  describe("GIVEN a completed flow is disabled and reenabled", () => {
    it("WHEN the executor reaches executingIntent again THEN it tracks the new flow completion", () => {
      // GIVEN
      const { result, rerenderWithProps } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      rerenderWithProps({ enabled: false });
      rerenderWithProps({ enabled: true });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });

      // THEN
      expect(mockedTrack).toHaveBeenNthCalledWith(1, "app_ready", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.stax,
      });
      expect(mockedTrack).toHaveBeenNthCalledWith(2, "deviceflow_completed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.stax,
        transport: "ble",
      });
    });

    it("WHEN the user cancels before executingIntent again THEN it tracks the new flow cancellation", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result, rerenderWithProps } = renderViewModel({ onUserCancel });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      rerenderWithProps({ enabled: false });
      rerenderWithProps({ enabled: true });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_aborted", {
        ...layerABaseProperties,
        sourceFlow: "swap",
      });
      expect(onUserCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe("GIVEN a non-completing executor state", () => {
    const nonCompleting: ExecutorState[] = [
      { type: "connectingDevice" },
      { type: "deviceDisconnected", device: makeConnectionResult().connectedDevice },
      { type: "initializingDeviceContext", connectionResult: makeConnectionResult() },
      { type: "idle" },
    ];

    it.each(nonCompleting)("WHEN state is $type THEN no additional Layer A event fires", state => {
      // GIVEN
      const { result } = renderViewModel();
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(state);
      });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalled();
    });
  });

  describe("GIVEN the drawer close interaction is triggered", () => {
    it("WHEN the header close button is pressed THEN it tracks the Close button click", () => {
      // GIVEN
      const { result } = renderViewModel();
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.onHeaderClosePressed();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        button: "Close",
      });
    });

    it("WHEN the backdrop is pressed THEN it tracks the Close button click", () => {
      // GIVEN
      const { result } = renderViewModel();
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.onBackdropPress();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        button: "Close",
      });
    });

    it("WHEN the user cancels (onClose) THEN it does NOT track the Close button click", () => {
      // GIVEN
      const { result } = renderViewModel();
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalledWith("button_clicked", expect.anything());
    });
  });

  describe("GIVEN a ViewModel that has not yet completed", () => {
    it("WHEN the user cancels from a non-blocking page THEN it fires deviceflow_aborted and forwards to the original onUserCancel", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result } = renderViewModel({ onUserCancel });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_aborted", {
        ...layerABaseProperties,
        sourceFlow: "swap",
      });
      expect(onUserCancel).toHaveBeenCalledTimes(1);
    });

    it("WHEN a child screen reported a failure before the user cancels THEN it fires deviceflow_failed with that failure", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.trackingContextValue.reportFailure({
          failureType: "InvalidProvider",
          countsAsFailure: true,
          modelId: DeviceModelId.stax,
          transport: "usb",
        });
      });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_failed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        failureType: "InvalidProvider",
        modelId: DeviceModelId.stax,
        transport: "usb",
      });
    });

    it("WHEN a child screen reported a failure before the user cancels THEN it gives that failure to the original onUserCancel", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result } = renderViewModel({ onUserCancel });
      const failure = { failureType: "WrongDeviceForAccount", countsAsFailure: true } as const;
      act(() => {
        result.current.trackingContextValue.reportFailure(failure);
      });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(onUserCancel).toHaveBeenCalledWith(failure);
    });

    it("WHEN the user cancels without any failure THEN it gives null to the original onUserCancel", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result } = renderViewModel({ onUserCancel });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(onUserCancel).toHaveBeenCalledWith(null);
    });

    it("WHEN the user retries after a disconnection and cancels THEN it fires deviceflow_aborted without failure", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult().connectedDevice,
        });
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({ type: "connectingDevice" });
      });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_aborted", {
        ...layerABaseProperties,
        sourceFlow: "swap",
      });
    });

    it("WHEN a failure is left by a previous flow THEN the next flow does not report it", () => {
      // GIVEN
      const { result, rerenderWithProps } = renderViewModel();
      act(() => {
        result.current.trackingContextValue.reportFailure({
          failureType: "DeviceNotOnboarded",
          countsAsFailure: true,
        });
      });
      rerenderWithProps({ enabled: false });
      rerenderWithProps({ enabled: true });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_aborted", {
        ...layerABaseProperties,
        sourceFlow: "swap",
      });
    });

    it("WHEN the device disconnected before the user cancels THEN it fires deviceflow_failed with the disconnected device", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result } = renderViewModel({ onUserCancel });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult({ type: "USB" }).connectedDevice,
        });
      });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith(
        "deviceflow_failed",
        expect.objectContaining({
          sourceFlow: "swap",
          failureType: "DeviceDisconnected",
          transport: "usb",
        }),
      );
      expect(onUserCancel).toHaveBeenCalledTimes(1);
    });

    it("WHEN the unmounting initializer reports an error after the disconnection THEN it still fires deviceflow_failed with the disconnection", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult({ type: "USB" }).connectedDevice,
        });
      });
      act(() => {
        result.current.trackingContextValue.reportFailure({
          failureType: "ConnectAppError",
          countsAsFailure: true,
          subError: "DeviceDisconnectedWhileSendingError",
        });
      });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith(
        "deviceflow_failed",
        expect.objectContaining({ failureType: "DeviceDisconnected", transport: "usb" }),
      );
      expect(mockedTrack).not.toHaveBeenCalledWith(
        "deviceflow_failed",
        expect.objectContaining({ subError: "DeviceDisconnectedWhileSendingError" }),
      );
    });

    it("WHEN a screen reports a failure after a retry reconnects THEN it fires deviceflow_failed with that failure", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult().connectedDevice,
        });
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({ type: "connectingDevice" });
      });
      act(() => {
        result.current.trackingContextValue.reportFailure({
          failureType: "ConnectionError",
          countsAsFailure: true,
          subError: "Unknown",
        });
      });

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith(
        "deviceflow_failed",
        expect.objectContaining({ failureType: "ConnectionError", subError: "Unknown" }),
      );
    });
  });

  describe("GIVEN a ViewModel that has already completed (executingIntent observed)", () => {
    it("WHEN the user cancels THEN it does NOT fire deviceflow_aborted but still forwards to the original onUserCancel", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result } = renderViewModel({ onUserCancel });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalledWith("deviceflow_aborted", expect.anything());
      expect(onUserCancel).toHaveBeenCalledTimes(1);
    });

    it("WHEN the intent failed and the user cancels THEN it fires deviceflow_intent_failed with the error and the device", () => {
      // GIVEN
      const onUserCancel = jest.fn();
      const { result } = renderViewModel({ onUserCancel });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "executingIntentError",
          error: { _tag: "DeviceDisconnectedWhileSendingError" },
          connectionResult: makeConnectionResult({ modelId: DMKDeviceModelId.NANO_X, type: "USB" }),
          extractedContext: TEST_EXTRACTED_CONTEXT,
        });
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledTimes(1);
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_intent_failed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        failureType: "IntentError",
        subError: "DeviceDisconnectedWhileSendingError",
        modelId: DeviceModelId.nanoX,
        transport: "usb",
      });
      expect(onUserCancel).toHaveBeenCalledTimes(1);
    });

    it("WHEN the device disconnected during the intent and the user cancels THEN it fires deviceflow_intent_failed with the disconnection", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult({ type: "USB" }).connectedDevice,
        });
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith(
        "deviceflow_intent_failed",
        expect.objectContaining({ failureType: "DeviceDisconnected", transport: "usb" }),
      );
    });

    it("WHEN the executor is in an invalid state and the user cancels THEN it fires deviceflow_intent_failed with the invalid operation", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "invalidOperation",
          error: new SetIntentDuringExecutionError(),
        });
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_intent_failed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        failureType: "InvalidOperation",
        subError: "SetIntentDuringExecutionError",
      });
    });

    it("WHEN the intent failed, a retry runs it again and the user cancels THEN it fires no event", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "executingIntentError",
          error: new Error("boom"),
          connectionResult: makeConnectionResult(),
          extractedContext: TEST_EXTRACTED_CONTEXT,
        });
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalled();
    });

    it("WHEN the intent failed and the user cancels twice THEN it fires deviceflow_intent_failed once", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "executingIntentError",
          error: new Error("boom"),
          connectionResult: makeConnectionResult(),
          extractedContext: TEST_EXTRACTED_CONTEXT,
        });
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledTimes(1);
    });

    it("GIVEN a reconnection after a disconnection, WHEN a retryable screen reports a failure and the user cancels, THEN it should fire deviceflow_intent_aborted with that failure", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult().connectedDevice,
        });
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({ type: "connectingDevice" });
      });
      act(() => {
        result.current.trackingContextValue.reportFailure({
          failureType: "DeviceLocked",
          countsAsFailure: false,
        });
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledTimes(1);
      expect(mockedTrack).toHaveBeenCalledWith(
        "deviceflow_intent_aborted",
        expect.objectContaining({ failureType: "DeviceLocked" }),
      );
    });

    it("GIVEN the intent ended, WHEN the device disconnects and the user cancels, THEN it should fire no event", () => {
      // GIVEN
      const { result } = renderViewModel();
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({ type: "idle" });
      });
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged({
          type: "deviceDisconnected",
          device: makeConnectionResult().connectedDevice,
        });
      });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).not.toHaveBeenCalled();
    });
  });

  describe("GIVEN analyticsProperties (e.g. wallet-api manifest) are provided", () => {
    const MANIFEST_PROPS = { manifestId: "swap-live-app", manifestName: "Swap" };

    it("WHEN the flow starts THEN deviceflow_started is enriched with the analytics properties", () => {
      // WHEN
      renderViewModel({ analyticsProperties: MANIFEST_PROPS });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_started", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        ...MANIFEST_PROPS,
      });
    });

    it("WHEN executingIntent is reached THEN app_ready and deviceflow_completed are enriched", () => {
      // GIVEN
      const { result } = renderViewModel({ analyticsProperties: MANIFEST_PROPS });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onExecutorStateChanged(executingIntentState());
      });

      // THEN
      expect(mockedTrack).toHaveBeenNthCalledWith(1, "app_ready", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.stax,
        ...MANIFEST_PROPS,
      });
      expect(mockedTrack).toHaveBeenNthCalledWith(2, "deviceflow_completed", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        modelId: DeviceModelId.stax,
        transport: "ble",
        ...MANIFEST_PROPS,
      });
    });

    it("WHEN the drawer is closed THEN the Close button_clicked is enriched", () => {
      // GIVEN
      const { result } = renderViewModel({ analyticsProperties: MANIFEST_PROPS });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.onHeaderClosePressed();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        button: "Close",
        ...MANIFEST_PROPS,
      });
    });

    it("WHEN the user cancels before completion THEN deviceflow_aborted is enriched", () => {
      // GIVEN
      const { result } = renderViewModel({ analyticsProperties: MANIFEST_PROPS });
      mockedTrack.mockClear();

      // WHEN
      act(() => {
        result.current.wrappedProps.onUserCancel();
      });

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("deviceflow_aborted", {
        ...layerABaseProperties,
        sourceFlow: "swap",
        ...MANIFEST_PROPS,
      });
    });
  });

  it("GIVEN the flow is enabled WHEN the ViewModel renders THEN it keeps the screen awake", () => {
    // WHEN
    renderViewModel({ enabled: true });

    // THEN
    expect(mockedUseKeepScreenAwake).toHaveBeenCalledWith(true);
  });

  it("GIVEN the flow is disabled WHEN the ViewModel renders THEN it does not keep the screen awake", () => {
    // WHEN
    renderViewModel({ enabled: false });

    // THEN
    expect(mockedUseKeepScreenAwake).toHaveBeenCalledWith(false);
  });
});
