import type { ReactNode } from "react";
import type { AccountUUID } from "@domain/entity-account";

export type AddAccountRow = {
  readonly accountUUID: AccountUUID;
  readonly title: string;
  readonly detail: string;
  readonly selected: boolean;
};

export type AddAccountFoundRow = {
  readonly accountUUID: AccountUUID;
  readonly title: string;
  readonly detail: string;
};

export type AddAccountScanning = {
  readonly title: string;
  readonly foundText?: string;
  readonly rows: readonly AddAccountFoundRow[];
  readonly stopLabel: string;
  readonly onStop: () => void;
};

export type AddAccountViewProps = {
  readonly visible: boolean;
  readonly scanning: AddAccountScanning | null;
  readonly pageBackground?: ReactNode;
  readonly title: string;
  readonly rows: readonly AddAccountRow[];
  readonly notice?: string;
  readonly continueLabel: string;
  readonly canContinue: boolean;
  readonly busy: boolean;
  readonly onToggle: (accountUUID: AccountUUID) => void;
  readonly onContinue: () => void;
};
