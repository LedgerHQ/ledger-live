import { useMemo } from "react";
import type { DeviceInitializerPlatformDefinition } from "@features/platform-device-intent";
import { createConnectAppDeviceInitializer } from "@features/platform-connect-app";
import { ensureAppReadyUseCase } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import type { ConnectAppInitSideEffects } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/types";
import {
  getEnsureAppReadyFailure,
  type DeviceFlowFailure,
  type EnsureAppReadyState,
} from "@ledgerhq/live-dmk-shared";
import { identitiesSlice } from "@domain/entity-client-identity";
import { setLastSeenDeviceInfo } from "~/actions/settings";
import { useStore } from "~/context/hooks";
import { settingsStoreSelector } from "~/reducers/settings";
import type { InitializationInput } from "../types";
import { getConnectedDeviceTrackingProperties } from "../utils/trackDeviceIntent";
import ContextInitializer, { type InitializerConfig } from ".";

type UseDeviceInitializerParams = {
  reportFailure: (failure: DeviceFlowFailure | null) => void;
  initializerConfig?: InitializerConfig;
};

export function useDeviceInitializer({
  reportFailure,
  initializerConfig,
}: UseDeviceInitializerParams): DeviceInitializerPlatformDefinition<
  EnsureAppReadyState,
  InitializationInput
> {
  const store = useStore();
  const dependencies = initializerConfig?.dependencies;

  return useMemo(() => {
    const sideEffects: ConnectAppInitSideEffects = {
      onDeviceIdObserved: deviceId => {
        store.dispatch(identitiesSlice.actions.addDeviceId(deviceId));
      },
      onLastSeenDeviceInfoObserved: ({ modelId, deviceInfo, apps }) => {
        store.dispatch(setLastSeenDeviceInfo({ modelId, deviceInfo, apps }));
      },
    };

    return {
      ...createConnectAppDeviceInitializer<InitializationInput>({
        runEnsureAppReady: ({ dmk, sessionId, input }) =>
          ensureAppReadyUseCase({
            dmk,
            sessionId,
            input,
            deprecationDismissedCurrencyNames: settingsStoreSelector(store.getState())
              .deprecationDoNotRemind,
            sideEffects,
            dependencies,
          }),
        onState: (state, connectionResult) =>
          reportFailure(
            getEnsureAppReadyFailure(
              state,
              getConnectedDeviceTrackingProperties(connectionResult.connectedDevice),
            ),
          ),
      }),
      component: ContextInitializer,
    };
  }, [dependencies, reportFailure, store]);
}
