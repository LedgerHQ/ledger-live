import React from "react";
import { getConnectDeviceSubError } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import {
  BaseDiscoveryErrorTypes,
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";

import { DiscoveryErrorState as DiscoveryErrorContent } from "LLD/components/DeviceConnection";
import { TrackDIEScreen } from "../../components/TrackDIEScreen";
import {
  CONNECT_DEVICE_BUTTON,
  getTrackingTransport,
  PAGE_CONNECT_DEVICE,
  trackConnectDeviceButtonClicked,
} from "../../utils/trackDeviceIntent";

type DiscoveryErrorStateProps = {
  state: Extract<ConnectDeviceUIState, { type: typeof ConnectDeviceUIStateTypes.DiscoveryError }>;
};

export function DiscoveryErrorState({
  state,
}: Readonly<DiscoveryErrorStateProps>): React.ReactNode {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();
  const trackingTransport = getTrackingTransport(state.error.transportId);

  if (state.error.type !== BaseDiscoveryErrorTypes.Unknown) {
    return null;
  }

  const { retry } = state;

  return (
    <>
      <TrackDIEScreen
        category={PAGE_CONNECT_DEVICE.DiscoveryError}
        {...(trackingTransport ? { transport: trackingTransport } : {})}
        subError={getConnectDeviceSubError(state.error)}
        refreshSource
      />
      <DiscoveryErrorContent
        state={{
          ...state,
          retry: retry
            ? () => {
                trackConnectDeviceButtonClicked({
                  sourceFlow,
                  button: CONNECT_DEVICE_BUTTON.Retry,
                  extraProperties: analyticsProperties,
                });
                retry();
              }
            : undefined,
        }}
      />
    </>
  );
}
