import {
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";

import type { ConnectNewDeviceErrorUIState } from "../types";

export function isErrorState(
  state: ConnectNewDeviceUIState,
): state is ConnectNewDeviceErrorUIState {
  return (
    state.type === ConnectNewDeviceUIStateTypes.DiscoveryError ||
    state.type === ConnectNewDeviceUIStateTypes.ConnectionError ||
    state.type === ConnectNewDeviceUIStateTypes.UnknownError
  );
}
