import { useCallback, useEffect, useRef, useState } from "react";
import {
  connectNewDevice,
  ConnectNewDeviceUIStateTypes,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-desktop";
import { connectedDeviceToDevice } from "@ledgerhq/live-dmk-shared";
import {
  getConnectedDeviceTrackingProperties,
  trackDeviceConnected,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import type {
  ConnectNewDeviceNonErrorUIState,
  ConnectNewDeviceProps,
  ConnectNewDeviceViewProps,
} from "./types";
import { useCheckIsNewDevice } from "LLD/components/DeviceConnection";
import { useConnectNewDeviceTracking } from "./useConnectNewDeviceTracking";
import { isErrorState } from "./utils/isErrorState";

// Shown until the use case emits its first state.
const INITIAL_STATE: ConnectNewDeviceNonErrorUIState = {
  type: ConnectNewDeviceUIStateTypes.Discovering,
  devices: [],
  scanningTransports: [],
  showDeviceNotFound: false,
};

type ViewState = Pick<ConnectNewDeviceViewProps, "state" | "lastNonErrorState">;

export function useConnectNewDeviceViewModel({
  sourceFlow,
  onConnected,
  onClose,
  onDeviceNotFound,
  delays,
}: ConnectNewDeviceProps): ConnectNewDeviceViewProps {
  const dmk = useDeviceManagementKit();
  const checkIsNewDevice = useCheckIsNewDevice();
  const [viewState, setViewState] = useState<ViewState>({
    state: INITIAL_STATE,
    lastNonErrorState: INITIAL_STATE,
  });

  // The flow starts once per mount: callers can pass new callbacks without restarting it.
  const callbacksRef = useRef({ onConnected, onClose, sourceFlow, checkIsNewDevice });
  useEffect(() => {
    callbacksRef.current = { onConnected, onClose, sourceFlow, checkIsNewDevice };
  }, [onConnected, onClose, sourceFlow, checkIsNewDevice]);
  const initialDelaysRef = useRef(delays);
  const handedOffRef = useRef(false);

  useEffect(() => {
    const subscription = connectNewDevice({
      dmk,
      onConnected: result => {
        handedOffRef.current = true;
        const { connectedDevice } = result;
        trackDeviceConnected({
          sourceFlow: callbacksRef.current.sourceFlow,
          ...getConnectedDeviceTrackingProperties(connectedDevice),
          extraProperties: {
            isNewDevice: callbacksRef.current.checkIsNewDevice(
              connectedDeviceToDevice(connectedDevice),
            ),
          },
        });
        callbacksRef.current.onConnected(result);
      },
      onClose: () => callbacksRef.current.onClose(),
      isMockServerEnabled: isMockServerTransportEnabled(),
      autoConnect: true,
      deviceNotFoundDelay: initialDelaysRef.current?.deviceNotFound,
      successDelay: initialDelaysRef.current?.success,
    }).subscribe({
      next: state =>
        setViewState(previous => ({
          state,
          lastNonErrorState: isErrorState(state) ? previous.lastNonErrorState : state,
        })),
    });

    return () => subscription.unsubscribe();
  }, [dmk]);

  const { state } = viewState;
  useConnectNewDeviceTracking(state, checkIsNewDevice, handedOffRef);

  const onCloseErrorDialog = useCallback(() => {
    switch (state.type) {
      case ConnectNewDeviceUIStateTypes.DiscoveryError:
      case ConnectNewDeviceUIStateTypes.ConnectionError:
        state.close();
        return;
      case ConnectNewDeviceUIStateTypes.UnknownError:
        callbacksRef.current.onClose();
        return;
      default:
        return;
    }
  }, [state]);

  const skipsSuccessView = delays?.success === 0;

  return {
    ...viewState,
    onDeviceNotFound,
    onCloseErrorDialog,
    checkIsNewDevice,
    skipsSuccessView,
  };
}
