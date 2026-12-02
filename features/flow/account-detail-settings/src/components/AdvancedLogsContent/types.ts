import type { AccountSettingsEventHandler } from "../../logic/accountSettingsEvent";
import type { AdvancedLogs } from "../../logic/buildAdvancedLogs";

export type AdvancedLogsContentProps = Readonly<{
  logs: AdvancedLogs;
  onCopied?: (copied: boolean) => void;
  onEvent?: AccountSettingsEventHandler;
}>;

export type AdvancedLogsContentViewProps = Readonly<{
  json: string;
  copyLabel: string;
  isCopied: boolean;
  onCopy: () => void;
}>;
