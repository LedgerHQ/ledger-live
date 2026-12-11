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

export function DeviceIntentExecutor<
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
>): React.ReactElement | null {
  const state = useExecutorHook(executorProps);
  if (!state) return null;

  const {
    DeviceConnectionComponent,
    DeviceContextInitializerComponent,
    DeviceDisconnectedComponent,
    IntentErrorComponent,
    InvalidOperationComponent,
  } = platformConfig;

  switch (state.phase) {
    case "deviceConnection":
      return (
        <DeviceConnectionComponent
          deviceConnectionParams={state.deviceConnectionParams}
          onConnected={state.onConnected}
          onClose={state.onClose}
        />
      );
    case "deviceDisconnected":
      return (
        <DeviceDisconnectedComponent
          device={state.device}
          onRetry={state.onRetry}
          onClose={state.onClose}
        />
      );
    case "deviceInitialization":
      return (
        <DeviceContextInitializerComponent
          connectionResult={state.connectionResult}
          deviceInitializationInput={state.deviceInitializationInput}
          onContextInitialized={state.onContextInitialized}
          onDeviceDisconnected={state.onDeviceDisconnected}
          config={initializerConfig}
          onClose={state.onClose}
        />
      );
    case "intentExecution": {
      const IntentComponent = state.intentComponent;
      return (
        <IntentComponent
          jobState={state.jobState}
          extraProps={state.intentComponentExtraProps}
          onClose={state.onClose}
        />
      );
    }
    case "intentError":
      return (
        <IntentErrorComponent
          error={state.error}
          device={state.device}
          onRetry={state.onRetry}
          onClose={state.onClose}
        />
      );
    case "invalidOperation":
      return <InvalidOperationComponent error={state.error} onClose={state.onClose} />;
    case "idle": {
      if (state.lastIntentSnapshot) {
        const IntentComponent = state.lastIntentSnapshot.intentComponent;
        return (
          <IntentComponent
            jobState={state.lastIntentSnapshot.jobState}
            extraProps={state.lastIntentSnapshot.intentComponentExtraProps}
            onClose={state.onClose}
          />
        );
      }
      return null;
    }
  }
}
