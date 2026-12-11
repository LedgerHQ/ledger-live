import React from "react";
import { getConnectDeviceSubError } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import {
  BaseConnectionErrorTypes,
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";

import { ConnectionErrorState as ConnectionErrorContent } from "LLD/components/DeviceConnection";
import { TrackDIEScreen } from "../../components/TrackDIEScreen";
import {
  CONNECT_DEVICE_BUTTON,
  getTrackingTransport,
  PAGE_CONNECT_DEVICE,
  trackConnectDeviceButtonClicked,
} from "../../utils/trackDeviceIntent";

type ConnectionErrorStateProps = {
  state: Extract<ConnectDeviceUIState, { type: typeof ConnectDeviceUIStateTypes.ConnectionError }>;
};

export function ConnectionErrorState({
  state,
}: Readonly<ConnectionErrorStateProps>): React.ReactNode {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();

  if (state.error.type !== BaseConnectionErrorTypes.Unknown) {
    return null;
  }

  const { retry } = state;

  return (
    <>
      <TrackDIEScreen
        category={PAGE_CONNECT_DEVICE.ConnectionError}
        modelId={state.device.deviceModelId}
        transport={getTrackingTransport(state.device.transport)}
        subError={getConnectDeviceSubError(state.error)}
        refreshSource
      />
      <ConnectionErrorContent
        state={{
          ...state,
          retry: () => {
            trackConnectDeviceButtonClicked({
              sourceFlow,
              button: CONNECT_DEVICE_BUTTON.Retry,
              extraProperties: analyticsProperties,
            });
            retry();
          },
        }}
      />
    </>
  );
}
