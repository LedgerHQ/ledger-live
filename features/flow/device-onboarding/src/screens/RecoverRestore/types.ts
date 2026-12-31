import type { DeviceVersions } from "@features/platform-device-onboarding-analytics";

export type RecoverRestoreScreenProps = Readonly<{
  deviceType: string | null;
  deviceVersions: DeviceVersions;
  /** The app's experimental header already takes the top inset. */
  hasExperimentalHeader?: boolean;
  onClose: () => void;
  onContinue: () => void;
}>;

export type RecoverRestoreRow = Readonly<{
  id: "identity" | "phrase";
  number: 1 | 2;
  description: string;
}>;

export type RecoverRestoreViewProps = Readonly<{
  title: string;
  description: string;
  rows: readonly RecoverRestoreRow[];
  continueLabel: string;
  closeLabel: string;
  hasExperimentalHeader: boolean;
  onClose: () => void;
  onContinue: () => void;
  deviceType: string | null;
  deviceVersions: DeviceVersions;
}>;

/** What the web screen takes: no experimental header there. */
export type RecoverRestoreWebScreenProps = Readonly<
  Omit<RecoverRestoreScreenProps, "hasExperimentalHeader">
>;
