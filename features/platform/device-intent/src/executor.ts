import type React from "react";
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import type {
  DeviceConnectionParams,
  DeviceConnectionResult,
  DeviceExtractedContext,
  Intent,
} from "./core";

// ---- Platform-injected components ----

/**
 * React component responsible for device selection and connection.
 *
 * Injected into the executor via {@link ExecutorPlatformConfiguration} so each
 * platform (LWM / LWD) can provide its own implementation.
 *
 * The component is expected to handle its own internal failures (e.g. pairing
 * errors, transport setup issues): they never surface to the executor.
 */
export type DeviceConnectionComponent = React.ComponentType<{
  deviceConnectionParams: DeviceConnectionParams;
  onConnected: (connectionResult: DeviceConnectionResult) => void;
  /** Call to request the executor to close (forwards to `DeviceIntentExecutorProps.onUserCancel`). */
  onClose: () => void;
}>;

/**
 * React component responsible for establishing the required device context
 * (installing/opening an app, performing derivation, etc.).
 *
 * Injected into the executor via {@link ExecutorPlatformConfiguration}.
 *
 * The component is expected to show its own failures (e.g. unsupported app or
 * firmware, initialization errors) with their actions: they never surface to
 * the executor. The caller only learns that the user closed the executor.
 * A disconnection is the exception: the component reports it with
 * `onDeviceDisconnected` and the executor shows its disconnected state.
 */
export type DeviceContextInitializerComponent<
  InitInput = void,
  InitializerConfig = void,
> = React.ComponentType<{
  connectionResult: DeviceConnectionResult;
  deviceInitializationInput: InitInput;
  onContextInitialized: (context: DeviceExtractedContext) => void;
  /** Call when the initialization failed because the device disconnected. */
  onDeviceDisconnected: () => void;
  /** Dependencies of the initializer (e.g. injected in tests). Lifecycle events are callback props, not config fields. */
  config?: InitializerConfig;
  /** Call to request the executor to close (forwards to `DeviceIntentExecutorProps.onUserCancel`). */
  onClose: () => void;
}>;

/**
 * React component rendered when an error occurs during intent execution.
 *
 * Injected into the executor via {@link ExecutorPlatformConfiguration}.
 */
export type ErrorComponent = React.ComponentType<{
  error: unknown;
  device: ConnectedDevice;
  onRetry: () => void;
  /** Call to request the executor to close (forwards to `DeviceIntentExecutorProps.onUserCancel`). */
  onClose: () => void;
}>;

/**
 * React component rendered when the executor detects that the device has
 * disconnected during initialization, intent execution, or while idle.
 *
 * Injected into the executor via {@link ExecutorPlatformConfiguration}.
 */
export type DeviceDisconnectedComponent = React.ComponentType<{
  device: ConnectedDevice;
  onRetry: () => void;
  /** Call to request the executor to close (forwards to `DeviceIntentExecutorProps.onUserCancel`). */
  onClose: () => void;
}>;

/**
 * React component rendered when the executor enters the terminal
 * `invalidOperation` state, signalling a caller-side orchestration bug.
 */
export type InvalidOperationComponent = React.ComponentType<{
  error: unknown;
  onClose: () => void;
}>;

/**
 * Platform-specific components injected into the base `DeviceIntentExecutor`.
 *
 * Platform wrappers (`LwmDeviceIntentExecutor`, `LwdDeviceIntentExecutor`)
 * supply this configuration so the executor itself remains platform-agnostic.
 */
export interface ExecutorPlatformConfiguration<InitInput = void, InitializerConfig = void> {
  DeviceConnectionComponent: DeviceConnectionComponent;
  DeviceContextInitializerComponent: DeviceContextInitializerComponent<
    InitInput,
    InitializerConfig
  >;
  DeviceDisconnectedComponent: DeviceDisconnectedComponent;
  IntentErrorComponent: ErrorComponent;
  InvalidOperationComponent: InvalidOperationComponent;
}

// ---- Executor state ----

/**
 * Observable state of the `DeviceIntentExecutor`, reported to the caller via
 * {@link DeviceIntentExecutorProps.onExecutorStateChanged}.
 *
 * States carry the data the executor has accumulated up to that point so that
 * callers can react without keeping their own out-of-band copy:
 * - `initializingDeviceContext` → `connectionResult` (set on `DEVICE_CONNECTED`).
 * - `executingIntent` → `connectionResult` and `extractedContext`
 *   (set on `DEVICE_CONNECTED` and `DEVICE_INITIALIZED` respectively).
 * - `executingIntentError` → both, plus the original error.
 * - `deviceDisconnected` → the disconnected device from the last successful connection.
 */
export type ExecutorState =
  | { type: "connectingDevice" }
  | { type: "deviceDisconnected"; device: ConnectedDevice }
  | {
      type: "initializingDeviceContext";
      connectionResult: DeviceConnectionResult;
    }
  | {
      type: "executingIntent";
      connectionResult: DeviceConnectionResult;
      extractedContext: DeviceExtractedContext;
    }
  | {
      type: "executingIntentError";
      error: unknown;
      connectionResult: DeviceConnectionResult;
      extractedContext: DeviceExtractedContext;
    }
  | { type: "invalidOperation"; error: unknown }
  | { type: "idle" };

// ---- Executor props ----

/**
 * Props for the `DeviceIntentExecutor` component.
 *
 * The caller owns the business flow and drives the executor by changing these
 * props (e.g. swapping the current intent, updating the device initialization params).
 *
 * @typeParam JobState - Discriminated union of states emitted by the current intent's job.
 * @typeParam Input - Input type for the current intent's job.
 * @typeParam ExtraProps - Extra props forwarded to the intent's UI component.
 * @typeParam InitInput - Input type for the device context initializer.
 * @typeParam Result - Final consumer-facing value produced by the intent's job.
 */
export interface DeviceIntentExecutorProps<
  JobState,
  Input,
  ExtraProps,
  InitInput = void,
  Result = undefined,
> {
  /** Parameters for device selection / connection. */
  deviceConnectionParams: DeviceConnectionParams;
  /** Initialization input; changing it triggers a new device-context initialisation. */
  deviceInitializationInput: InitInput;
  /** The current intent to execute. */
  intent: Intent<JobState, Input, ExtraProps, Result>;
  /** Extra props forwarded directly to the intent's UI component. */
  intentComponentExtraProps: ExtraProps;
  /** When `false` the executor is hidden and inactive; setting to `false` terminates any running job. */
  enabled: boolean;
  /** Called when the user performs an action that cancels the current execution
   * (e.g. user closes the bottom sheet containing the executor, or clicks a "Close" CTA in a given error state, etc.).
   */
  onUserCancel: () => void;
  /** Optional. Set to a new value to request cancellation of the ongoing job. */
  cancelIntentRequestId?: string;
  /** Optional. Called whenever the executor's own lifecycle state changes. */
  onExecutorStateChanged?: (executorState: ExecutorState) => void;
  /** Optional. Called whenever the running job emits a new state. */
  onIntentJobStateChanged?: (jobState: JobState) => void;
  /** Optional. Called when the job observable completes. */
  onIntentJobComplete?: () => void;
  /** Optional. Called when the job observable errors. */
  onIntentJobError?: (error: unknown) => void;
}
