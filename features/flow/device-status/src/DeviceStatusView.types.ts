import type { DeviceVerdict } from "@features/platform-device-kit";
import type {
  DeviceStatusActiveDevice,
  DeviceStatusConnection,
  DeviceStatusRow,
} from "./DeviceStatus.types";

export type DeviceStatusViewProps = Readonly<{
  activeDevice: DeviceStatusActiveDevice | null;
  verdict: DeviceVerdict;
  /** Changes when the verdict or the active device changes, so the ring pulses. */
  pulseKey: string;
  /** Minutes since the active device was last seen connected, missing while it is (PRD D22). */
  minutesSinceConnected?: number;
  isOpen: boolean;
  /** One list, no sections (PRD D21): the active device first, then by status. */
  rows: ReadonlyArray<DeviceStatusRow>;
  connection: DeviceStatusConnection;
  onOpen: () => void;
  onClose: () => void;
  onSelectRow: (key: string) => void;
  onReconnect: () => void;
  onManageDevices: () => void;
}>;
