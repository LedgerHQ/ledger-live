import type { AccountUUID } from "@domain/entity-account";

export type AddAccountRow = {
  readonly accountUUID: AccountUUID;
  readonly title: string;
  readonly detail: string;
  readonly selected: boolean;
};

export type AddAccountViewProps = {
  readonly visible: boolean;
  readonly title: string;
  readonly rows: readonly AddAccountRow[];
  readonly notice?: string;
  readonly continueLabel: string;
  readonly rescanLabel: string;
  readonly backLabel: string;
  readonly canContinue: boolean;
  readonly busy: boolean;
  readonly onToggle: (accountUUID: AccountUUID) => void;
  readonly onContinue: () => void;
  readonly onRescan: () => void;
  readonly onBack: () => void;
};
