import type { ChangeLanguageDialogProps } from "~/renderer/components/SyncOnboarding/Manual/EarlySecurityChecks/useChangeLanguagePrompt";
import type { Language as DeviceLanguage } from "@ledgerhq/types-live";

export type DeviceLanguageDialogProps = ChangeLanguageDialogProps;

export type DeviceLanguageDialogStep = "offer" | "installing" | "installed";

export type DeviceLanguageDialogViewProps = Readonly<{
  device: DeviceLanguageDialogProps["device"];
  step: DeviceLanguageDialogStep;
  deviceLanguage: DeviceLanguage;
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
