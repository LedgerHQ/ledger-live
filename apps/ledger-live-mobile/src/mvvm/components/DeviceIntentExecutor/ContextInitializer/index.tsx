import type { DeviceInitializerPlatformDefinition } from "@features/platform-device-intent";
import type { EnsureAppReadyUseCaseDependencies } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import { LoadingStateType, type EnsureAppReadyState } from "@ledgerhq/live-dmk-shared";
import React, { useMemo } from "react";
import type { InitializationInput } from "../types";
import { ContextInitializerView } from "./ContextInitializerView";
import { buildInitializerDevice } from "./utils/buildInitializerDevice";

export type InitializerConfig =
  | {
      dependencies?: Partial<EnsureAppReadyUseCaseDependencies>;
    }
  | undefined;

const LOADING_STATE: EnsureAppReadyState = { type: LoadingStateType.Loading };

const ContextInitializer: DeviceInitializerPlatformDefinition<
  EnsureAppReadyState,
  InitializationInput
>["component"] = ({ jobState, connectionResult, onClose }) => {
  const device = useMemo(() => buildInitializerDevice(connectionResult), [connectionResult]);

  return (
    <ContextInitializerView state={jobState ?? LOADING_STATE} device={device} onCancel={onClose} />
  );
};

export default ContextInitializer;
