import React from "react";
import { getConnectDeviceSubError, type ConnectionErrorUIState } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import { BaseConnectionErrorTypes, type ConnectionError } from "@ledgerhq/live-dmk-desktop";

import { ConnectionErrorState as ConnectionErrorContent } from "LLD/components/DeviceConnection";
import { TrackDIEScreen } from "../../components/TrackDIEScreen";
import {
  CONNECT_DEVICE_BUTTON,
  getTrackingTransport,
  PAGE_CONNECT_DEVICE,
  trackConnectDeviceButtonClicked,
} from "../../utils/trackDeviceIntent";

type ConnectionErrorStateProps = {
  state: ConnectionErrorUIState<ConnectionError>;
  /** Sent with the page when the flow knows it. The DIE does not send it. */
  isNewDevice?: boolean;
};

export function ConnectionErrorState({
  state,
  isNewDevice,
}: Readonly<ConnectionErrorStateProps>): React.ReactNode {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();

  if (state.error.type !== BaseConnectionErrorTypes.Unknown) {
    return null;
  }

  const subError = getConnectDeviceSubError(state.error);
  const { retry } = state;

  return (
    <>
      <TrackDIEScreen
        category={PAGE_CONNECT_DEVICE.ConnectionError}
        modelId={state.device.deviceModelId}
        transport={getTrackingTransport(state.device.transport)}
        {...(isNewDevice === undefined ? {} : { isNewDevice })}
        subError={subError}
        refreshSource
      />
      <ConnectionErrorContent
        state={{
          ...state,
          retry: () => {
            trackConnectDeviceButtonClicked({
              sourceFlow,
              button: CONNECT_DEVICE_BUTTON.Retry,
              subError,
              extraProperties: analyticsProperties,
            });
            retry();
          },
        }}
      />
    </>
  );
}
