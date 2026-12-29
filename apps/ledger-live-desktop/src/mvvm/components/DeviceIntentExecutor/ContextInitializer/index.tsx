import React from "react";
import type { DeviceContextInitializerComponent } from "@features/platform-device-intent";
import type { EnsureAppReadyUseCaseDependencies } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import type { InitializationInput } from "../types";
import { CloseDeviceIntentExecutorContext } from "./CloseDeviceIntentExecutorContext";
import { ContextInitializerView } from "./ContextInitializerView";
import { useContextInitializerViewModel } from "./useContextInitializerViewModel";

export type InitializerConfig =
  | {
      dependencies?: Partial<EnsureAppReadyUseCaseDependencies>;
    }
  | undefined;

const ContextInitializer: DeviceContextInitializerComponent<
  InitializationInput,
  InitializerConfig
> = ({
  connectionResult,
  deviceInitializationInput,
  onContextInitialized,
  onDeviceDisconnected,
  config,
  onClose,
}) => {
  const { state, device } = useContextInitializerViewModel({
    connectionResult,
    deviceInitializationInput,
    onContextInitialized,
    onDeviceDisconnected,
    dependencies: config?.dependencies,
  });

  return (
    <CloseDeviceIntentExecutorContext.Provider value={onClose}>
      <ContextInitializerView state={state} device={device} onCancel={onClose} />
    </CloseDeviceIntentExecutorContext.Provider>
  );
};

export default ContextInitializer;
