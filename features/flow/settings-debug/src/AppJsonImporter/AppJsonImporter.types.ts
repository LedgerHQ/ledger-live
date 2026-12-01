import type { ChangeEvent, RefObject } from "react";

/** What an app.json import loaded. */
export type AppJsonImportResult = Readonly<{ importedCount: number; failedCount: number }>;

export type AppJsonImporterProps = Readonly<{
  /** Takes the text of the app.json file; rejects with an Error when the content is not usable. */
  importAppJson: (content: string) => Promise<AppJsonImportResult>;
  testID?: string;
}>;

export type AppJsonImporterViewProps = Readonly<{
  title: string;
  description: string;
  buttonLabel: string;
  isLoading: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onBrowse: () => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  testID?: string;
}>;
