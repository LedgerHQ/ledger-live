import React from "react";

import { ConnectNewDeviceView } from "./ConnectNewDeviceView";
import type { ConnectNewDeviceProps } from "./types";
import { useConnectNewDeviceViewModel } from "./useConnectNewDeviceViewModel";

export type { ConnectNewDeviceProps } from "./types";

/**
 * Finds a Ledger device over USB that the app does not know yet, connects to it, and gives the
 * open DMK session to `onConnected`. The caller owns the header and the feature flag.
 */
export function ConnectNewDevice(props: Readonly<ConnectNewDeviceProps>) {
  return <ConnectNewDeviceView {...useConnectNewDeviceViewModel(props)} />;
}
