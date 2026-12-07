import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { Subject, type Observable } from "rxjs";
import {
  FinalStateType,
  LoadingStateType,
  RetryableStateType,
  type DeviceExtractedContext,
  type EnsureAppReadyState,
} from "../device-action/EnsureAppReady/state";
import { createConnectAppDeviceInitializer } from "./createConnectAppDeviceInitializer";

type Input = { appName: string };

const connectionResult = {
  dmk: { id: "dmk" },
  sessionId: "session-id",
  connectedDevice: { id: "device" },
} as unknown as DeviceConnectionResult;

const extractedContext: DeviceExtractedContext = {
  currentOsVersion: "1.0.0",
  osUpdateAvailable: false,
  currentAppName: "Bitcoin",
  currentAppVersion: "2.0.0",
  derivedAddress: undefined,
};

function setup() {
  const states = new Subject<EnsureAppReadyState>();
  const runEnsureAppReady = jest.fn((): Observable<EnsureAppReadyState> => states);
  const onState = jest.fn();
  const onResult = jest.fn();
  const initializer = createConnectAppDeviceInitializer<Input>({ runEnsureAppReady, onState });
  const emitted: EnsureAppReadyState[] = [];
  const observer = { next: jest.fn(), error: jest.fn(), complete: jest.fn() };
  const subscription = initializer
    .job({ deviceConnectionResult: connectionResult, input: { appName: "Bitcoin" }, onResult })
    .subscribe({
      next: state => {
        emitted.push(state);
        observer.next(state);
      },
      error: observer.error,
      complete: observer.complete,
    });
  return { states, runEnsureAppReady, onState, onResult, emitted, observer, subscription };
}

describe("createConnectAppDeviceInitializer", () => {
  it("GIVEN a connected device, WHEN the job starts, THEN it should run Connect App with the session and the input", () => {
    // GIVEN / WHEN
    const { runEnsureAppReady } = setup();

    // THEN
    expect(runEnsureAppReady).toHaveBeenCalledWith({
      dmk: connectionResult.dmk,
      sessionId: "session-id",
      input: { appName: "Bitcoin" },
    });
  });

  it("GIVEN Connect App emits states, WHEN the job runs, THEN it should emit them and report each one", () => {
    // GIVEN
    const { states, onState, emitted } = setup();
    const busy: EnsureAppReadyState = { type: RetryableStateType.DeviceBusy, retry: jest.fn() };

    // WHEN
    states.next({ type: LoadingStateType.Loading });
    states.next(busy);

    // THEN
    expect(emitted).toEqual([{ type: LoadingStateType.Loading }, busy]);
    expect(onState).toHaveBeenNthCalledWith(
      1,
      { type: LoadingStateType.Loading },
      connectionResult,
    );
    expect(onState).toHaveBeenNthCalledWith(2, busy, connectionResult);
  });

  it("GIVEN Connect App succeeds, WHEN the success state is emitted, THEN it should report the extracted context", () => {
    // GIVEN
    const { states, onResult, emitted } = setup();
    const success: EnsureAppReadyState = { type: FinalStateType.Success, extractedContext };

    // WHEN
    states.next(success);

    // THEN
    expect(emitted).toEqual([success]);
    expect(onResult).toHaveBeenCalledWith(extractedContext);
  });

  it("GIVEN Connect App fails with a disconnection, WHEN the error state is emitted, THEN the job should fail with that error and emit nothing", () => {
    // GIVEN
    const { states, observer, onState } = setup();
    const disconnection = { _tag: "DeviceDisconnectedWhileSendingError" };

    // WHEN
    states.next({ type: FinalStateType.Error, error: disconnection });

    // THEN
    expect(observer.error).toHaveBeenCalledWith(disconnection);
    expect(observer.next).not.toHaveBeenCalled();
    expect(onState).not.toHaveBeenCalled();
  });

  it("GIVEN Connect App fails with a wrapped disconnection, WHEN the error state is emitted, THEN the job should fail with that error", () => {
    // GIVEN
    const { states, observer } = setup();
    const disconnection = {
      _tag: "SecureChannelError",
      originalError: { _tag: "SendApduEmptyResponseError" },
    };

    // WHEN
    states.next({ type: FinalStateType.Error, error: disconnection });

    // THEN
    expect(observer.error).toHaveBeenCalledWith(disconnection);
  });

  it("GIVEN Connect App fails with another error, WHEN the error state is emitted, THEN the job should emit it as a state", () => {
    // GIVEN
    const { states, observer, emitted } = setup();
    const failure: EnsureAppReadyState = { type: FinalStateType.Error, error: new Error("boom") };

    // WHEN
    states.next(failure);

    // THEN
    expect(emitted).toEqual([failure]);
    expect(observer.error).not.toHaveBeenCalled();
  });

  it("GIVEN the Connect App observable fails with a disconnection, WHEN it errors, THEN the job should fail with that error", () => {
    // GIVEN
    const { states, observer } = setup();
    const disconnection = { _tag: "DeviceDisconnectedBeforeSendingApdu" };

    // WHEN
    states.error(disconnection);

    // THEN
    expect(observer.error).toHaveBeenCalledWith(disconnection);
  });

  it("GIVEN the Connect App observable fails with another error, WHEN it errors, THEN the job should emit an error state and complete", () => {
    // GIVEN
    const { states, observer, emitted, onState } = setup();
    const error = new Error("boom");

    // WHEN
    states.error(error);

    // THEN
    expect(emitted).toEqual([{ type: FinalStateType.Error, error }]);
    expect(onState).toHaveBeenCalledWith({ type: FinalStateType.Error, error }, connectionResult);
    expect(observer.complete).toHaveBeenCalled();
    expect(observer.error).not.toHaveBeenCalled();
  });

  it("GIVEN a running job, WHEN it is unsubscribed, THEN it should stop Connect App", () => {
    // GIVEN
    const { states, subscription } = setup();

    // WHEN
    subscription.unsubscribe();

    // THEN
    expect(states.observed).toBe(false);
  });
});
