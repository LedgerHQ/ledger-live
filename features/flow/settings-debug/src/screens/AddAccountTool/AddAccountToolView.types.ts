import type { ReactNode } from "react";

export type AddAccountToolViewProps = Readonly<{
  currencyLabel: string;
  currencies: Array<{ value: string; label: string }>;
  currencyId: string | undefined;
  addedLabel: string | undefined;
  leaveLabel: string;
  /** The flow of the chosen currency, keyed so that another currency mounts a new flow. */
  flow: Readonly<{ key: string; node: ReactNode }> | undefined;
  onCurrency: (currencyId: string) => void;
  onLeave: () => void;
  testID: string;
}>;
