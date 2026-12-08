import { useCallback, useEffect, useRef, useState } from "react";
import {
  connectNewDevice,
  ConnectNewDeviceUIStateTypes,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-desktop";
import { useSelector } from "LLD/hooks/redux";
import { themeSelector } from "~/renderer/actions/general";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import type {
  ConnectNewDeviceNonErrorUIState,
  ConnectNewDeviceProps,
  ConnectNewDeviceViewProps,
} from "./types";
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
  onConnected,
  onClose,
  onDeviceNotFound,
  delays,
}: ConnectNewDeviceProps): ConnectNewDeviceViewProps {
  const dmk = useDeviceManagementKit();
  const theme = useSelector(themeSelector);
  const [viewState, setViewState] = useState<ViewState>({
    state: INITIAL_STATE,
    lastNonErrorState: INITIAL_STATE,
  });

  // The flow starts once per mount: callers can pass new callbacks without restarting it.
  const callbacksRef = useRef({ onConnected, onClose });
  useEffect(() => {
    callbacksRef.current = { onConnected, onClose };
  }, [onConnected, onClose]);
  const initialDelaysRef = useRef(delays);

  useEffect(() => {
    const subscription = connectNewDevice({
      dmk,
      onConnected: result => callbacksRef.current.onConnected(result),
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

  return { ...viewState, theme, onDeviceNotFound, onCloseErrorDialog };
}
