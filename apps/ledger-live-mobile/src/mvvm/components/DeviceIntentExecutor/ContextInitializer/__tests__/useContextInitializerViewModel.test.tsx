import React from "react";
import { Observable, Subject } from "rxjs";
import { act, renderHook } from "@tests/test-renderer";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { DeviceId } from "@domain/entity-client-identity";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceInfo } from "@ledgerhq/types-live";
import {
  DeviceInteractionRequiredType,
  FinalStateType,
  LoadingStateType,
  ledgerToDmkDeviceIdMap,
  type EnsureAppReadyState,
} from "@ledgerhq/live-dmk-shared";
import { ensureAppReadyUseCase } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import type { State } from "~/reducers/types";
import { useContextInitializerViewModel } from "../useContextInitializerViewModel";
import { DeviceIntentTrackingProvider } from "../../utils/DeviceIntentTrackingContext";
import type { InitializationInput } from "../../types";

jest.mock("@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase", () => ({
  ensureAppReadyUseCase: jest.fn(),
}));

const mockedEnsureAppReadyUseCase = jest.mocked(ensureAppReadyUseCase);
const mockReportFailure = jest.fn();

const connectionResult = {
  dmk: { name: "dmk" },
  sessionId: "session-1",
  compatDeviceId: "device-id",
  compatDeviceName: "Ledger Nano X",
  compatDeviceWired: false,
  connectedDevice: {
    modelId: ledgerToDmkDeviceIdMap[DeviceModelId.nanoX],
  },
} as unknown as DeviceConnectionResult;

const deviceInitializationInput: InitializationInput = {
  appName: "Ethereum",
  dependencies: ["1inch"],
  requireLatestFirmware: false,
};

const extractedContext = {
  currentOsVersion: "2.0.0",
  osUpdateAvailable: false,
  currentAppName: "Ethereum",
  currentAppVersion: "1.0.0",
  derivedAddress: "0x123",
};

function setupObservable() {
  const subject = new Subject<EnsureAppReadyState>();
  mockedEnsureAppReadyUseCase.mockReturnValue(subject.asObservable());
  return subject;
}

function withDeprecationDoNotRemind(
  deprecationDoNotRemind = ["Ethereum"],
  sourceFlow: "my_ledger" | "debug" = "my_ledger",
) {
  return {
    overrideInitialState: (state: State): State => ({
      ...state,
      settings: {
        ...state.settings,
        deprecationDoNotRemind,
      },
    }),
    innerWrapper: ({ children }: { children?: React.ReactNode }) => (
      <DeviceIntentTrackingProvider value={{ sourceFlow, reportFailure: mockReportFailure }}>
        {children}
      </DeviceIntentTrackingProvider>
    ),
  };
}

function renderViewModel({
  onContextInitialized = jest.fn(),
  onDeviceDisconnected = jest.fn(),
  deprecationDoNotRemind,
  sourceFlow = "my_ledger",
}: {
  onContextInitialized?: jest.Mock;
  onDeviceDisconnected?: jest.Mock;
  deprecationDoNotRemind?: string[];
  sourceFlow?: "my_ledger" | "debug";
} = {}) {
  return {
    ...renderHook(
      () =>
        useContextInitializerViewModel({
          connectionResult,
          deviceInitializationInput,
          onContextInitialized,
          onDeviceDisconnected,
        }),
      withDeprecationDoNotRemind(deprecationDoNotRemind, sourceFlow),
    ),
    onContextInitialized,
    onDeviceDisconnected,
  };
}

describe("useContextInitializerViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupObservable();
  });

  it("should initialise with loading state and a normalised device", () => {
    const { result } = renderViewModel();

    expect(result.current.state).toEqual({ type: LoadingStateType.Loading });
    expect(result.current.device).toEqual(
      expect.objectContaining({
        id: "device-id",
        modelId: DeviceModelId.nanoX,
        name: "Ledger Nano X",
        wired: false,
      }),
    );
  });

  it("should start ensureAppReadyUseCase with connection, input and dismissed deprecations", () => {
    const deprecationDoNotRemind = ["Ethereum", "Bitcoin"];

    renderViewModel({ deprecationDoNotRemind });

    expect(mockedEnsureAppReadyUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        dmk: connectionResult.dmk,
        sessionId: connectionResult.sessionId,
        input: deviceInitializationInput,
        deprecationDismissedCurrencyNames: deprecationDoNotRemind,
      }),
    );
  });

  it("should update state when the use case emits a non-final state", () => {
    const subject = setupObservable();
    const { result } = renderViewModel();
    const nextState: EnsureAppReadyState = { type: DeviceInteractionRequiredType.UnlockDevice };

    act(() => {
      subject.next(nextState);
    });

    expect(result.current.state).toEqual(nextState);
  });

  it("should notify context initialization once when the use case succeeds", () => {
    const subject = setupObservable();
    const onContextInitialized = jest.fn();
    const { result } = renderViewModel({ onContextInitialized });
    const successState: EnsureAppReadyState = {
      type: FinalStateType.Success,
      extractedContext,
    };

    act(() => {
      subject.next(successState);
      subject.next(successState);
    });

    expect(result.current.state).toEqual(successState);
    expect(onContextInitialized).toHaveBeenCalledTimes(1);
    expect(onContextInitialized).toHaveBeenCalledWith(extractedContext);
  });

  it("should expose final error state when the observable errors", () => {
    const subject = setupObservable();
    const { result } = renderViewModel();
    const error = new Error("unexpected");

    act(() => {
      subject.error(error);
    });

    expect(result.current.state).toEqual({
      type: FinalStateType.Error,
      error,
    });
  });

  it("should unsubscribe from the use case on cleanup", () => {
    const unsubscribe = jest.fn();
    mockedEnsureAppReadyUseCase.mockReturnValue(
      new Observable<EnsureAppReadyState>(() => unsubscribe),
    );
    const { unmount } = renderViewModel();

    unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("GIVEN use case side effects WHEN they observe device metadata THEN they update mobile stores", () => {
    // GIVEN
    const { store } = renderViewModel();
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];
    const deviceId = DeviceId.fromString("010203");
    const deviceInfo = { version: "2.0.0" } as DeviceInfo;
    const apps = [{ name: "Bitcoin", version: "2.2.0" }];

    // WHEN
    sideEffects.onDeviceIdObserved(deviceId);
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo,
      apps,
      latestFirmware: null,
    });

    // THEN
    const state = store.getState();
    expect(state.identities.deviceIds).toHaveLength(1);
    expect(state.identities.deviceIds[0].equals(deviceId)).toBe(true);
    expect(state.settings.seenDevices).toEqual([
      {
        modelId: DeviceModelId.nanoX,
        deviceInfo,
        apps,
      },
    ]);
  });

  it("GIVEN the use case fails WHEN the error is displayed THEN it reports a connect app failure with the error tag", () => {
    // GIVEN
    const subject = setupObservable();
    renderViewModel();

    // WHEN
    act(() => {
      subject.error({ _tag: "SendApduTimeoutError" });
    });

    // THEN
    expect(mockReportFailure).toHaveBeenLastCalledWith(
      expect.objectContaining({
        failureType: "ConnectAppError",
        countsAsFailure: true,
        subError: "SendApduTimeoutError",
        modelId: DeviceModelId.nanoX,
      }),
    );
  });

  it("GIVEN a final error caused by a disconnection, WHEN the use case emits it, THEN it should report the disconnection with its error to the executor and not show the error", () => {
    // GIVEN
    const subject = setupObservable();
    const { result, onDeviceDisconnected } = renderViewModel();
    const disconnectionError = {
      _tag: "SecureChannelError",
      originalError: { _tag: "DeviceDisconnectedWhileSendingError" },
    };
    mockReportFailure.mockClear();

    // WHEN
    act(() => {
      subject.next({ type: FinalStateType.Error, error: disconnectionError });
    });

    // THEN
    expect(onDeviceDisconnected).toHaveBeenCalledTimes(1);
    expect(onDeviceDisconnected).toHaveBeenCalledWith(disconnectionError);
    expect(result.current.state).toEqual({ type: LoadingStateType.Loading });
    expect(mockReportFailure).not.toHaveBeenCalled();
  });

  it("GIVEN metadata fetching was skipped (app already open) WHEN initialization succeeds THEN it exits read-only mode", () => {
    // GIVEN
    const subject = setupObservable();
    const { store } = renderViewModel();
    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);

    // WHEN
    act(() => {
      subject.next({
        type: FinalStateType.Success,
        extractedContext: {
          connectedDevice: { modelId: "stax" } as never,
          sessionId: "session-1",
          dmk: {} as never,
        } as never,
      });
    });

    // THEN
    expect(store.getState().settings.readOnlyModeEnabled).toBe(false);
  });

  it("GIVEN an onboarded device WHEN its metadata is observed THEN it exits read-only mode", () => {
    // GIVEN
    const { store } = renderViewModel();
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];

    // WHEN
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo: { version: "2.0.0", onboarded: true, isBootloader: false } as DeviceInfo,
      apps: [],
      latestFirmware: null,
    });

    // THEN
    expect(store.getState().settings.readOnlyModeEnabled).toBe(false);
  });

  it("GIVEN an unseeded device WHEN its metadata is observed THEN it keeps read-only mode", () => {
    // GIVEN
    const { store } = renderViewModel();
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];

    // WHEN
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo: { version: "2.0.0", onboarded: false, isBootloader: false } as DeviceInfo,
      apps: [],
      latestFirmware: null,
    });

    // THEN
    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);
  });

  it("GIVEN a device in bootloader mode WHEN its metadata is observed THEN it keeps read-only mode", () => {
    // GIVEN
    const { store } = renderViewModel();
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];

    // WHEN
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo: { version: "2.0.0", onboarded: true, isBootloader: true } as DeviceInfo,
      apps: [],
      latestFirmware: null,
    });

    // THEN
    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);
  });

  it("GIVEN an unseeded device whose metadata was observed WHEN initialization succeeds THEN it keeps read-only mode", () => {
    // GIVEN
    const subject = setupObservable();
    const { store } = renderViewModel();
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo: { version: "2.0.0", onboarded: false, isBootloader: false } as DeviceInfo,
      apps: [],
      latestFirmware: null,
    });

    // WHEN
    act(() => {
      subject.next({
        type: FinalStateType.Success,
        extractedContext: {
          connectedDevice: { modelId: "stax" } as never,
          sessionId: "session-1",
          dmk: {} as never,
        } as never,
      });
    });

    // THEN
    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);
  });

  it("GIVEN a debug sourceFlow WHEN an onboarded device is observed THEN it keeps read-only mode", () => {
    // GIVEN
    setupObservable();
    const { store } = renderViewModel({ sourceFlow: "debug" });
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];

    // WHEN
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo: { version: "2.0.0", onboarded: true, isBootloader: false } as DeviceInfo,
      apps: [],
      latestFirmware: null,
    });

    // THEN
    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);
  });
});
