import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { log } from "@ledgerhq/logs";
import {
  connectNewDevice,
  ConnectNewDeviceUIStateTypes,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-mobile";
import {
  useCheckIsNewConnectedDevice,
  useCheckIsNewDevice,
  useSaveConnectedDevice,
} from "LLM/components/DeviceConnection";
import {
  getConnectedDeviceTrackingProperties,
  trackDeviceConnected,
} from "LLM/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { useActiveDeviceStore, useMultiSessionInput } from "LLM/components/ActiveDevice";
import { useSelector } from "~/context/hooks";
import { isMockServerEnabledSelector } from "~/reducers/settings";
import type {
  ConnectNewDeviceNonErrorUIState,
  ConnectNewDeviceProps,
  ConnectNewDeviceViewProps,
} from "./types";
import { useConnectNewDeviceTracking } from "./useConnectNewDeviceTracking";
import { isErrorState } from "./utils/isErrorState";

const LOG_TYPE = "ConnectNewDevice";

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
  onDeviceNotFound,
  onClose,
  delays,
}: ConnectNewDeviceProps): ConnectNewDeviceViewProps {
  const platform = Platform.OS === "ios" ? "ios" : "android";
  const dmk = useDeviceManagementKit();
  const isMockServerEnabled = useSelector(isMockServerEnabledSelector);
  const saveConnectedDevice = useSaveConnectedDevice();
  const activeDeviceStore = useActiveDeviceStore();
  const getMultiSessionInput = useMultiSessionInput();
  const checkIsNewConnectedDevice = useCheckIsNewConnectedDevice();
  const checkIsNewDevice = useCheckIsNewDevice();
  const [viewState, setViewState] = useState<ViewState>({
    state: INITIAL_STATE,
    lastNonErrorState: INITIAL_STATE,
  });

  // The flow starts once per mount: callers can pass new callbacks without restarting it.
  const callbacksRef = useRef({ onConnected, onClose, sourceFlow, checkIsNewConnectedDevice });
  useEffect(() => {
    callbacksRef.current = { onConnected, onClose, sourceFlow, checkIsNewConnectedDevice };
  }, [onConnected, onClose, sourceFlow, checkIsNewConnectedDevice]);
  const initialDelaysRef = useRef(delays);

  if (!dmk) {
    log(LOG_TYPE, "DMK unavailable");
    throw new Error("Device Management Kit is not available");
  }

  useEffect(() => {
    const subscription = connectNewDevice({
      dmk,
      onConnected: result => {
        const { connectedDevice } = result;
        // Before the save, which makes every device known.
        trackDeviceConnected({
          sourceFlow: callbacksRef.current.sourceFlow,
          ...getConnectedDeviceTrackingProperties(connectedDevice),
          extraProperties: {
            isNewDevice: callbacksRef.current.checkIsNewConnectedDevice(connectedDevice),
          },
        });
        saveConnectedDevice(connectedDevice);
        activeDeviceStore?.setActive(result.sessionId);
        callbacksRef.current.onConnected(result);
      },
      onClose: () => callbacksRef.current.onClose(),
      deviceNotFoundDelay: initialDelaysRef.current?.deviceNotFound,
      successDelay: initialDelaysRef.current?.success,
      isMockServerEnabled,
      multiSession: getMultiSessionInput().multiSession,
    }).subscribe({
      next: state =>
        setViewState(previous => ({
          state,
          lastNonErrorState: isErrorState(state) ? previous.lastNonErrorState : state,
        })),
    });

    return () => subscription.unsubscribe();
  }, [activeDeviceStore, dmk, getMultiSessionInput, isMockServerEnabled, saveConnectedDevice]);

  const { state } = viewState;
  useConnectNewDeviceTracking(state, { reportsOutcome: true });

  const onCloseErrorSheet = useCallback(() => {
    switch (state.type) {
      case ConnectNewDeviceUIStateTypes.DiscoveryError:
      case ConnectNewDeviceUIStateTypes.ConnectionError:
        state.close();
        return;
      case ConnectNewDeviceUIStateTypes.UnknownError:
        callbacksRef.current.onClose();
        return;
      default:
        // The sheet also reports a close when the state leaves an error: nothing to do then.
        return;
    }
  }, [state]);

  return {
    ...viewState,
    platform,
    onDeviceNotFound,
    onCloseErrorSheet,
    checkIsNewDevice,
  };
}
