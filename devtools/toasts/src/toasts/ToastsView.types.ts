import type { ToastCaseGroup } from "./cases";

export type ToastsViewProps = Readonly<{
  groups: readonly ToastCaseGroup[];
  onDismissAll: () => void;
}>;
