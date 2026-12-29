import React from "react";
import type { DeviceIntentExecutorProps, ExecutorPlatformConfiguration } from "./executor";
import {
  useDeviceIntentExecutor,
  type DeviceIntentExecutorHookState,
} from "./useDeviceIntentExecutor";

type Props<
  JobState,
  Input,
  ExtraProps,
  InitInput,
  InitializerConfig,
  Result = undefined,
> = DeviceIntentExecutorProps<JobState, Input, ExtraProps, InitInput, Result> & {
  platformConfig: ExecutorPlatformConfiguration<InitInput, InitializerConfig>;
  initializerConfig?: InitializerConfig;
  /**
   * @internal Test-only override. Inject a mock hook in unit tests.
   * Not intended for production use — the default is correct for all
   * runtime scenarios.
   */
  useExecutorHook?: (
    props: DeviceIntentExecutorProps<JobState, Input, ExtraProps, InitInput, Result>,
  ) => DeviceIntentExecutorHookState<JobState, Input, ExtraProps, InitInput> | null;
};

export type DeviceIntentExecutorPhase = DeviceIntentExecutorHookState<
  unknown,
  unknown,
  unknown,
  unknown
>["phase"];

export type DeviceIntentExecutorUi = {
  readonly element: React.ReactElement | null;
  readonly phase: DeviceIntentExecutorPhase | null;
};

/** Runs the executor and returns its screen instead of rendering it. */
export function useDeviceIntentExecutorUi<
  JobState,
  Input,
  ExtraProps,
  InitInput,
  InitializerConfig,
  Result = undefined,
>({
  useExecutorHook = useDeviceIntentExecutor,
  platformConfig,
  initializerConfig,
  ...executorProps
}: Props<
  JobState,
  Input,
  ExtraProps,
  InitInput,
  InitializerConfig,
  Result
>): DeviceIntentExecutorUi {
  const state = useExecutorHook(executorProps);
  if (!state) return { element: null, phase: null };

  const {
    DeviceConnectionComponent,
    DeviceContextInitializerComponent,
    DeviceDisconnectedComponent,
    IntentErrorComponent,
    InvalidOperationComponent,
  } = platformConfig;

  switch (state.phase) {
    case "deviceConnection":
      return {
        phase: state.phase,
        element: (
          <DeviceConnectionComponent
            deviceConnectionParams={state.deviceConnectionParams}
            onConnected={state.onConnected}
            onClose={state.onClose}
          />
        ),
      };
    case "deviceDisconnected":
      return {
        phase: state.phase,
        element: (
          <DeviceDisconnectedComponent
            device={state.device}
            onRetry={state.onRetry}
            onClose={state.onClose}
          />
        ),
      };
    case "deviceInitialization":
      return {
        phase: state.phase,
        element: (
          <DeviceContextInitializerComponent
            connectionResult={state.connectionResult}
            deviceInitializationInput={state.deviceInitializationInput}
            onContextInitialized={state.onContextInitialized}
            onDeviceDisconnected={state.onDeviceDisconnected}
            config={initializerConfig}
            onClose={state.onClose}
          />
        ),
      };
    case "intentExecution": {
      const IntentComponent = state.intentComponent;
      return {
        phase: state.phase,
        element: (
          <IntentComponent
            jobState={state.jobState}
            extraProps={state.intentComponentExtraProps}
            onClose={state.onClose}
          />
        ),
      };
    }
    case "intentError":
      return {
        phase: state.phase,
        element: (
          <IntentErrorComponent
            error={state.error}
            device={state.device}
            onRetry={state.onRetry}
            onClose={state.onClose}
          />
        ),
      };
    case "invalidOperation":
      return {
        phase: state.phase,
        element: <InvalidOperationComponent error={state.error} onClose={state.onClose} />,
      };
    case "idle": {
      if (!state.lastIntentSnapshot) return { phase: state.phase, element: null };
      const IntentComponent = state.lastIntentSnapshot.intentComponent;
      return {
        phase: state.phase,
        element: (
          <IntentComponent
            jobState={state.lastIntentSnapshot.jobState}
            extraProps={state.lastIntentSnapshot.intentComponentExtraProps}
            onClose={state.onClose}
          />
        ),
      };
    }
  }
}

export function DeviceIntentExecutor<
  JobState,
  Input,
  ExtraProps,
  InitInput,
  InitializerConfig,
  Result = undefined,
>(
  props: Props<JobState, Input, ExtraProps, InitInput, InitializerConfig, Result>,
): React.ReactElement | null {
  return useDeviceIntentExecutorUi(props).element;
}
