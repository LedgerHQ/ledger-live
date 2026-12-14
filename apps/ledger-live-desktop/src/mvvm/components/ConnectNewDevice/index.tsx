import React from "react";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";

import { ConnectNewDeviceView } from "./ConnectNewDeviceView";
import type { ConnectNewDeviceProps } from "./types";
import { useConnectNewDeviceViewModel } from "./useConnectNewDeviceViewModel";

export type { ConnectNewDeviceProps } from "./types";

/**
 * Finds a Ledger device over USB that the app does not know yet, connects to it, and gives the
 * open DMK session to `onConnected`. The caller owns the header and the feature flag. It sends its
 * analytics events itself, with the `sourceFlow` of the caller.
 */
export function ConnectNewDevice(props: Readonly<ConnectNewDeviceProps>) {
  return (
    <DeviceIntentTrackingProvider value={{ sourceFlow: props.sourceFlow }}>
      <ConnectNewDeviceContainer {...props} />
    </DeviceIntentTrackingProvider>
  );
}

// Inside the provider: the view model sends the flow events.
function ConnectNewDeviceContainer(props: Readonly<ConnectNewDeviceProps>) {
  return <ConnectNewDeviceView {...useConnectNewDeviceViewModel(props)} />;
}
