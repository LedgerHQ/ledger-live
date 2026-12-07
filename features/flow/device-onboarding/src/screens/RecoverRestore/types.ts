export type RecoverRestoreScreenProps = Readonly<{
  deviceType: string | null;
  deviceVersion: string | null;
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
  deviceVersion: string | null;
}>;
