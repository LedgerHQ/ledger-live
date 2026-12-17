import { useCallback, useEffect, useRef, useState } from "react";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { dmkToLedgerDeviceIdMap, getConnectDeviceFailure } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import {
  connectDevice,
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
  webHidTransportIdentifier,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-desktop";
import { getEnv } from "@shared/env";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useLazyOnboardingActions } from "LLD/hooks/useLazyOnboardingActions";
import { addNewDeviceModel } from "~/renderer/actions/settings";
import { knownDevicesSelector } from "~/renderer/reducers/knownDevices";
import type { DesktopDeviceConnectionParams } from "../types";
import {
  getTrackingTransport,
  trackDeviceConnected,
  trackDeviceConnecting,
  trackDevicePrompted,
} from "../utils/trackDeviceIntent";

type UseConnectionViewModelParams = {
  deviceConnectionParams: DesktopDeviceConnectionParams;
  onConnected: (connectionResult: DeviceConnectionResult) => void;
};

export type ConnectionViewModel = {
  state: ConnectDeviceUIState;
  onConnectLedgerDevice: () => void;
  onBuyLedgerDevice: () => void;
};

export function useConnectionViewModel({
  deviceConnectionParams: { acceptedDeviceModelIds, expectedSessionId },
  onConnected,
}: UseConnectionViewModelParams): ConnectionViewModel {
  const dispatch = useDispatch();
  const dmk = useDeviceManagementKit();
  const knownDevices = useSelector(knownDevicesSelector);
  // Plugging in a device updates knownDevices while connecting. Keep the initial value so that
  // the update cannot restart dmk.connect and race the active WebHID connection.
  const knownDevicesRef = useRef(knownDevices);
  const { handleConnect, handleBuyDevice } = useLazyOnboardingActions();
  const { sourceFlow, analyticsProperties, reportFailure } = useDeviceIntentTracking();
  const [state, setState] = useState<ConnectDeviceUIState>({
    type: ConnectDeviceUIStateTypes.Loading,
  });
  const firedRef = useRef({
    prompted: false,
    connecting: false,
  });

  useEffect(() => {
    switch (state.type) {
      case ConnectDeviceUIStateTypes.Discovering:
      case ConnectDeviceUIStateTypes.WaitingForSelectedDevice:
        if (firedRef.current.prompted) return;
        firedRef.current.prompted = true;
        trackDevicePrompted({ sourceFlow, extraProperties: analyticsProperties });
        return;
      case ConnectDeviceUIStateTypes.Connecting:
        if (firedRef.current.connecting) return;
        firedRef.current.connecting = true;
        trackDeviceConnecting({
          sourceFlow,
          modelId: state.device.deviceModelId,
          transport: state.device.transport === webHidTransportIdentifier ? "usb" : "ble",
          extraProperties: analyticsProperties,
        });
    }
  }, [analyticsProperties, sourceFlow, state]);

  const wrappedOnConnected = useCallback(
    (result: DeviceConnectionResult) => {
      const modelId = dmkToLedgerDeviceIdMap[result.connectedDevice.modelId];
      const transport = result.connectedDevice.type === "USB" ? "usb" : "ble";

      trackDeviceConnected({
        sourceFlow,
        modelId,
        transport,
        extraProperties: analyticsProperties,
      });

      dispatch(addNewDeviceModel({ deviceModelId: modelId }));

      onConnected(result);
    },
    [analyticsProperties, dispatch, onConnected, sourceFlow],
  );

  useEffect(() => {
    const handleState = (nextState: ConnectDeviceUIState) => {
      setState(nextState);
      reportFailure(getConnectDeviceFailure(nextState, getTrackingTransport));
    };

    if (expectedSessionId !== undefined) {
      let device;
      try {
        device = expectedSessionId
          ? dmk.getConnectedDevice({ sessionId: expectedSessionId })
          : null;
      } catch (error) {
        handleState({ type: ConnectDeviceUIStateTypes.UnknownError, error });
        return;
      }
      if (
        !device ||
        device.sessionId !== expectedSessionId ||
        (acceptedDeviceModelIds.length > 0 && !acceptedDeviceModelIds.includes(device.modelId))
      ) {
        handleState({
          type: ConnectDeviceUIStateTypes.UnknownError,
          error: new Error("The connected device does not match the requested device"),
        });
        return;
      }
      handleState({ type: ConnectDeviceUIStateTypes.Connected });
      wrappedOnConnected({
        dmk,
        sessionId: device.sessionId,
        connectedDevice: device,
        compatDeviceId: device.id,
        compatDeviceName: device.name,
        compatDeviceWired: device.type === "USB",
      });
      return;
    }

    const subscription = connectDevice({
      knownDevices: knownDevicesRef.current,
      acceptedDeviceModelIds: acceptedDeviceModelIds.map(
        deviceModelId => dmkToLedgerDeviceIdMap[deviceModelId],
      ),
      dmk,
      onConnected: wrappedOnConnected,
      isMockServerEnabled: getEnv("MOCK_SERVER_TRANSPORT"),
    }).subscribe({ next: handleState });

    return () => {
      subscription.unsubscribe();
    };
  }, [acceptedDeviceModelIds, dmk, expectedSessionId, reportFailure, wrappedOnConnected]);

  return {
    state,
    onConnectLedgerDevice: handleConnect,
    onBuyLedgerDevice: handleBuyDevice,
  };
}
