import type { ReactNode } from "react";

export type CrashScreenProps = Readonly<{
  error: Error;
  withoutAppData?: boolean;
  children?: ReactNode;
}>;

export type CrashScreenViewProps = Readonly<{
  error: Error;
  withoutAppData: boolean;
  errorDetails: string;
  appVersion: string;
  canReset: boolean;
  showTroubleshooting: boolean;
  onOpenTroubleshooting: () => void;
  onOpenUserDataDirectory: () => void;
  onExportLogs: (exportLogs: () => Promise<void>) => void;
  children?: ReactNode;
}>;
