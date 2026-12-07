import React from "react";
import type { DeviceIntentExecutorProps, ExecutorPlatformConfiguration } from "./executor";
import {
  useDeviceIntentExecutor,
  type DeviceIntentExecutorHookParams,
  type DeviceIntentExecutorHookState,
} from "./useDeviceIntentExecutor";

type Props<
  JobState,
  Input,
  ExtraProps,
  InitInput,
  InitJobState,
  Result = undefined,
> = DeviceIntentExecutorProps<JobState, Input, ExtraProps, InitInput, Result> & {
  platformConfig: ExecutorPlatformConfiguration<InitInput, InitJobState>;
  /**
   * @internal Test-only override. Inject a mock hook in unit tests.
   * Not intended for production use — the default is correct for all
   * runtime scenarios.
   */
  useExecutorHook?: (
    params: DeviceIntentExecutorHookParams<
      JobState,
      Input,
      ExtraProps,
      InitInput,
      Result,
      InitJobState
    >,
  ) => DeviceIntentExecutorHookState<JobState, Input, ExtraProps, InitJobState> | null;
};

export function DeviceIntentExecutor<
  JobState,
  Input,
  ExtraProps,
  InitInput,
  InitJobState,
  Result = undefined,
>({
  useExecutorHook = useDeviceIntentExecutor,
  platformConfig,
  ...executorProps
}: Props<JobState, Input, ExtraProps, InitInput, InitJobState, Result>): React.ReactElement | null {
  const {
    DeviceConnectionComponent,
    deviceInitializer,
    DeviceDisconnectedComponent,
    IntentErrorComponent,
    InvalidOperationComponent,
  } = platformConfig;
  const state = useExecutorHook({ ...executorProps, deviceInitializer });
  if (!state) return null;

  const DeviceInitializerComponent = deviceInitializer.component;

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
        <DeviceInitializerComponent
          jobState={state.jobState}
          connectionResult={state.connectionResult}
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
