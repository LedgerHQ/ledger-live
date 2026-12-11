import React from "react";

import { ConnectNewDeviceToolView } from "./ConnectNewDeviceToolView";
import { useConnectNewDeviceToolViewModel } from "./useConnectNewDeviceToolViewModel";

export function ConnectNewDeviceToolScreen() {
  return <ConnectNewDeviceToolView {...useConnectNewDeviceToolViewModel()} />;
}
