import type { AppRestoreItem } from "../../logic/appRestoreItems";

export type AppsRestoreDialogProps = Readonly<{
  isOpen: boolean;
  /** True while the allow manager dialog asks for the same device. */
  suspended: boolean;
  productName: string;
  apps: readonly AppRestoreItem[];
  isLocked: boolean;
  /** The failure to show: the listing or the restore, when it stopped. */
  error: Error | null;
  onRetry: () => void;
  /** Given only while listing, where the user may cancel the restore. */
  onCancel?: () => void;
}>;
