import { useEffect, useLayoutEffect, useRef } from "react";
import {
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import {
  getConnectNewDeviceFailure,
  type Device,
  type DeviceFlowFailure,
} from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";

import {
  getTrackingTransport,
  trackDeviceConnecting,
  trackDeviceflowCanceled,
  trackDevicePrompted,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";

/** Desktop discovers over USB only. */
export const SCANNING_MODE = "usb";

/**
 * Sends the flow events of Connect New Device: `device_prompted` once discovery runs,
 * `device_connecting` at each connection, and `deviceflow_aborted` or `deviceflow_failed` when the
 * flow unmounts before a connection.
 *
 * `handedOffRef` is set once the connected device moves into the onboarding funnel. That unmounts
 * this flow after a successful connection, so the unmount must not be reported as aborted.
 */
export function useConnectNewDeviceTracking(
  state: ConnectNewDeviceUIState,
  checkIsNewDevice: (device: Device) => boolean,
  handedOffRef: Readonly<{ current: boolean }>,
): void {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();

  const latestRef = useRef({ sourceFlow, analyticsProperties });
  useLayoutEffect(() => {
    latestRef.current = { sourceFlow, analyticsProperties };
  });

  const isPromptedRef = useRef(false);
  const previousTypeRef = useRef<ConnectNewDeviceUIState["type"] | null>(null);
  // The error shown last, reported when the flow ends on it.
  const failureRef = useRef<DeviceFlowFailure | null>(null);
  const isConnectedRef = useRef(false);

  useEffect(() => {
    const previousType = previousTypeRef.current;
    previousTypeRef.current = state.type;

    const trackPromptedOnce = () => {
      if (isPromptedRef.current) return;
      isPromptedRef.current = true;
      trackDevicePrompted({
        sourceFlow,
        extraProperties: { ...analyticsProperties, scanningMode: SCANNING_MODE },
      });
    };

    switch (state.type) {
      case ConnectNewDeviceUIStateTypes.Discovering:
        failureRef.current = null;
        // Until discovery runs, the scanned transports are unknown.
        if (state.scanningTransports.length === 0) return;
        trackPromptedOnce();
        return;
      case ConnectNewDeviceUIStateTypes.Connecting:
        failureRef.current = null;
        // An auto-connect can reach Connecting in the same render as Discovering.
        trackPromptedOnce();
        if (previousType === ConnectNewDeviceUIStateTypes.Connecting) return;
        trackDeviceConnecting({
          sourceFlow,
          modelId: state.device.deviceModelId,
          transport: getTrackingTransport(state.device.transport) ?? "usb",
          extraProperties: { ...analyticsProperties, isNewDevice: checkIsNewDevice(state.device) },
        });
        return;
      case ConnectNewDeviceUIStateTypes.Connected:
      case ConnectNewDeviceUIStateTypes.Done:
        failureRef.current = null;
        isConnectedRef.current = true;
        return;
      case ConnectNewDeviceUIStateTypes.Terminated:
        return;
      default:
        failureRef.current = getConnectNewDeviceFailure(state, getTrackingTransport);
    }
  }, [analyticsProperties, checkIsNewDevice, sourceFlow, state]);

  useEffect(() => {
    const latest = latestRef;
    const failure = failureRef;
    const isConnected = isConnectedRef;
    const handedOff = handedOffRef;

    return () => {
      if (isConnected.current || handedOff.current) return;
      trackDeviceflowCanceled({
        sourceFlow: latest.current.sourceFlow,
        extraProperties: latest.current.analyticsProperties,
        failure: failure.current,
      });
    };
  }, [handedOffRef]);
}
