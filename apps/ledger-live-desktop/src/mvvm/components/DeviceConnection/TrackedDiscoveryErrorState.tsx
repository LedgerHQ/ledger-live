import React from "react";
import { getConnectDeviceSubError, type DiscoveryErrorUIState } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import { BaseDiscoveryErrorTypes, type DiscoveryError } from "@ledgerhq/live-dmk-desktop";

import { DiscoveryErrorState as DiscoveryErrorContent } from "./DiscoveryErrorState";
import { TrackDIEScreen } from "LLD/components/DeviceIntentExecutor/components/TrackDIEScreen";
import {
  CONNECT_DEVICE_BUTTON,
  getTrackingTransport,
  PAGE_CONNECT_DEVICE,
  trackConnectDeviceButtonClicked,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";

type TrackedDiscoveryErrorStateProps = {
  state: DiscoveryErrorUIState<DiscoveryError>;
};

export function TrackedDiscoveryErrorState({
  state,
}: Readonly<TrackedDiscoveryErrorStateProps>): React.ReactNode {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();
  const trackingTransport = getTrackingTransport(state.error.transportId);

  if (state.error.type !== BaseDiscoveryErrorTypes.Unknown) {
    return null;
  }

  const subError = getConnectDeviceSubError(state.error);
  const { retry } = state;

  return (
    <>
      {/* A failed retry shows its error without an unmount: the key sends the page again. */}
      <TrackDIEScreen
        key={`${subError}:${trackingTransport ?? ""}`}
        category={PAGE_CONNECT_DEVICE.DiscoveryError}
        {...(trackingTransport ? { transport: trackingTransport } : {})}
        subError={subError}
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
                  subError,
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
