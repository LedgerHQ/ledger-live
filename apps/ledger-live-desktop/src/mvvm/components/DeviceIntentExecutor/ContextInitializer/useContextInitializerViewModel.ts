import { useEffect, useMemo, useRef, useState } from "react";
import {
  isDeviceDisconnectedError,
  type DeviceConnectionResult,
  type DeviceExtractedContext,
} from "@features/platform-device-intent";
import { identitiesSlice } from "@domain/entity-client-identity";
import {
  ensureAppReadyUseCase,
  type EnsureAppReadyUseCaseDependencies,
} from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import type { ConnectAppInitSideEffects } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/types";
import {
  FinalStateType,
  getEnsureAppReadyFailure,
  LoadingStateType,
  type EnsureAppReadyState,
} from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { addNewDeviceModel, setLastSeenDeviceInfo } from "~/renderer/actions/settings";
import { settingsStoreSelector } from "~/renderer/reducers/settings";
import type { InitializationInput } from "../types";
import { getConnectedDeviceTrackingProperties } from "../utils/trackDeviceIntent";
import type { InitializerDevice } from "./types";
import { buildInitializerDevice } from "./utils/buildInitializerDevice";

type UseContextInitializerViewModelParams = {
  connectionResult: DeviceConnectionResult;
  deviceInitializationInput: InitializationInput;
  onContextInitialized: (context: DeviceExtractedContext) => void;
  onDeviceDisconnected: (error: unknown) => void;
  dependencies?: Partial<EnsureAppReadyUseCaseDependencies>;
};

type UseContextInitializerViewModelResult = {
  state: EnsureAppReadyState;
  device: InitializerDevice;
};

const LOADING_STATE: EnsureAppReadyState = { type: LoadingStateType.Loading };

export function useContextInitializerViewModel({
  connectionResult,
  deviceInitializationInput,
  onContextInitialized,
  onDeviceDisconnected,
  dependencies,
}: UseContextInitializerViewModelParams): UseContextInitializerViewModelResult {
  const dispatch = useDispatch();
  const deprecationDismissedCurrencyNames = useSelector(
    state => settingsStoreSelector(state).deprecationDoNotRemind,
  );
  const [state, setState] = useState<EnsureAppReadyState>(LOADING_STATE);
  const completedRef = useRef(false);
  const onContextInitializedRef = useRef(onContextInitialized);
  const onDeviceDisconnectedRef = useRef(onDeviceDisconnected);
  const { reportFailure, sourceFlow } = useDeviceIntentTracking();

  useEffect(() => {
    onContextInitializedRef.current = onContextInitialized;
    onDeviceDisconnectedRef.current = onDeviceDisconnected;
  });

  const device = useMemo(() => buildInitializerDevice(connectionResult), [connectionResult]);

  const sideEffects = useMemo<ConnectAppInitSideEffects>(
    () => ({
      onDeviceIdObserved: deviceId => {
        dispatch(identitiesSlice.actions.addDeviceId(deviceId));
      },
      onLastSeenDeviceInfoObserved: ({ modelId, deviceInfo, apps, latestFirmware }) => {
        dispatch(
          setLastSeenDeviceInfo({
            lastSeenDevice: {
              modelId,
              deviceInfo,
              apps,
            },
            latestFirmware,
            source: sourceFlow === "ledger_sync" ? "wallet_sync" : "device_connection",
          }),
        );
        dispatch(addNewDeviceModel({ deviceModelId: modelId }));
      },
    }),
    [dispatch, sourceFlow],
  );

  useEffect(() => {
    const { dmk, sessionId } = connectionResult;
    const trackingDevice = getConnectedDeviceTrackingProperties(connectionResult.connectedDevice);
    const handleState = (nextState: EnsureAppReadyState) => {
      if (nextState.type === FinalStateType.Error && isDeviceDisconnectedError(nextState.error)) {
        onDeviceDisconnectedRef.current(nextState.error);
        return;
      }
      setState(nextState);
      reportFailure(getEnsureAppReadyFailure(nextState, trackingDevice));
    };
    completedRef.current = false;
    handleState(LOADING_STATE);

    const subscription = ensureAppReadyUseCase({
      dmk,
      sessionId,
      input: deviceInitializationInput,
      deprecationDismissedCurrencyNames,
      sideEffects,
      dependencies,
    }).subscribe({
      next: nextState => {
        handleState(nextState);

        if (nextState.type === FinalStateType.Success && !completedRef.current) {
          completedRef.current = true;
          onContextInitializedRef.current(nextState.extractedContext);
        }
      },
      error: error => {
        handleState({ type: FinalStateType.Error, error });
      },
    });

    return () => subscription.unsubscribe();
  }, [
    connectionResult,
    deprecationDismissedCurrencyNames,
    dependencies,
    deviceInitializationInput,
    reportFailure,
    sideEffects,
  ]);

  return { state, device };
}
