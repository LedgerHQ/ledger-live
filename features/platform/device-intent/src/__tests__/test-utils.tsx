import { NEVER, Observable, type Subscriber } from "rxjs";
import type {
  DeviceConnectionResult,
  DeviceExtractedContext,
  DeviceInitializerDefinition,
  DeviceJobParams,
  Intent,
} from "../core";

export type MockDeviceInitializationInput = {
  appName: string;
};

export const defaultDeviceInitializationInput: MockDeviceInitializationInput = {
  appName: "Ethereum",
};

export function makeDeviceInitializationInput(
  overrides: Partial<MockDeviceInitializationInput> = {},
): MockDeviceInitializationInput {
  return {
    appName: "Ethereum",
    ...overrides,
  };
}

export const makeExtractedContext = (): DeviceExtractedContext => ({
  currentOsVersion: "2.0.0",
  osUpdateAvailable: false,
  currentAppName: "Ethereum",
  currentAppVersion: "1.10.0",
});

export const makeIntent = (
  overrides: Partial<Intent<unknown, unknown, unknown>> = {},
): Intent<unknown, unknown, unknown> => ({
  uuid: "intent-1",
  label: "test-intent",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: () => NEVER,
  component: () => null,
  input: undefined,
  ...overrides,
});

export const makeConnectionResult = (sessionId = "session-1"): DeviceConnectionResult => ({
  dmk: {} as DeviceConnectionResult["dmk"],
  sessionId,
  connectedDevice: {} as DeviceConnectionResult["connectedDevice"],
  compatDeviceId: "compat-1",
  compatDeviceName: "Test device",
  compatDeviceWired: true,
});

export function flushMicrotasks(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export type ControllableDeviceInitializer<Input = unknown> = ReturnType<
  typeof makeControllableDeviceInitializer<Input>
>;

/** A device initializer whose job a test drives: emit states, report the context or fail. */
export function makeControllableDeviceInitializer<Input = unknown>() {
  const runs: Array<{
    params: DeviceJobParams<Input, DeviceExtractedContext>;
    subscriber: Subscriber<unknown>;
    isStopped: () => boolean;
  }> = [];
  const job = jest.fn(
    (params: DeviceJobParams<Input, DeviceExtractedContext>) =>
      new Observable<unknown>(subscriber => {
        let stopped = false;
        runs.push({ params, subscriber, isStopped: () => stopped });
        return () => {
          stopped = true;
        };
      }),
  );
  const definition: DeviceInitializerDefinition<unknown, Input> = {
    label: "test-initializer",
    job,
  };
  const lastRun = () => runs[runs.length - 1];
  return {
    definition,
    job,
    runs,
    runner: (params: Omit<DeviceJobParams<Input, DeviceExtractedContext>, "input">) =>
      job({ ...params, input: undefined as Input }),
    succeed: (context: DeviceExtractedContext = makeExtractedContext()) =>
      lastRun().params.onResult(context),
    emit: (state: unknown) => lastRun().subscriber.next(state),
    fail: (error: unknown) => lastRun().subscriber.error(error),
  };
}
