import type {
  ConnectNewDeviceUIState,
  ConnectNewDeviceUIStateTypes,
} from "@ledgerhq/live-dmk-desktop";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";

import type { AnimationTheme } from "./animations";

export type ConnectNewDeviceProps = {
  /** Called once, after the success view, with the open DMK session. */
  onConnected: (result: DeviceConnectionResult) => void;
  /** Called when the user closes a discovery error or an unknown error. */
  onClose: () => void;
  /** Shows "I don't see my device" after the device not found delay. */
  onDeviceNotFound?: () => void;
  /** Read once, when the flow starts. */
  delays?: { deviceNotFound?: number; success?: number };
};

type ErrorUIStateType =
  | typeof ConnectNewDeviceUIStateTypes.DiscoveryError
  | typeof ConnectNewDeviceUIStateTypes.ConnectionError
  | typeof ConnectNewDeviceUIStateTypes.UnknownError;

export type ConnectNewDeviceErrorUIState = Extract<
  ConnectNewDeviceUIState,
  { type: ErrorUIStateType }
>;

export type ConnectNewDeviceNonErrorUIState = Exclude<
  ConnectNewDeviceUIState,
  { type: ErrorUIStateType }
>;

export type ConnectNewDeviceViewProps = {
  state: ConnectNewDeviceUIState;
  /** The state under the error dialog. */
  lastNonErrorState: ConnectNewDeviceNonErrorUIState;
  /** The app theme, which picks the animation files. */
  theme: AnimationTheme;
  onDeviceNotFound?: () => void;
  onCloseErrorDialog: () => void;
};
