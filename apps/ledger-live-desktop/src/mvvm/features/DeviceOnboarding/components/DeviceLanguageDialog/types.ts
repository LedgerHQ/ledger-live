import type { DeviceLanguageOffer } from "../../hooks/useDeviceLanguageStep";

export type DeviceLanguageDialogProps = DeviceLanguageOffer;

export type DeviceLanguageDialogStep = "offer" | "installing" | "installed";

export type DeviceLanguageDialogViewProps = Readonly<{
  device: DeviceLanguageDialogProps["device"];
  step: DeviceLanguageDialogStep;
  language: DeviceLanguageDialogProps["language"];
  canDismiss: boolean;
  title: string;
  description: string;
  changeLabel: string;
  dontChangeLabel: string;
  closeLabel: string;
  onChange: () => void;
  onClose: () => void;
  onInstalled: () => void;
  onInstallError: (error: Error) => void;
}>;
