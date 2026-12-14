import type { ConnectNewDeviceUIState } from "@ledgerhq/live-dmk-shared";

import type { DesktopConnectionError, DesktopDiscoveryError } from "../connectDevice/types";

export { ConnectNewDeviceUIStateTypes } from "@ledgerhq/live-dmk-shared";

export type DesktopConnectNewDeviceUIState = ConnectNewDeviceUIState<
  DesktopDiscoveryError,
  DesktopConnectionError
>;
