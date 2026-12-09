import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import type { UiHook } from "@ledgerhq/live-common/wallet-api/handlers/types";

export type DeviceConnectRequest = {
  appName?: string;
  devices?: Parameters<UiHook["device.select"]>[0]["devices"];
  allowNonOnboardedDevice?: boolean;
  requireSecureConnection?: boolean;
  manifestId: string;
  manifestName: string;
  canStart?: () => boolean;
  onSuccess: (result: AppResult) => void;
  onCancel: () => void;
};

export type DeviceConnectDrawerProps = {
  request: DeviceConnectRequest;
  isOpen: boolean;
  onClose: () => void;
  onDismissed: () => void;
};
