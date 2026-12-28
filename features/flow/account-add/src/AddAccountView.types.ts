import type { ReactNode } from "react";
import type { AccountUUID } from "@domain/entity-account";
import type { ScanGateComponent } from "./sessions/scanGate";

export type AddAccountFoundRow = {
  readonly accountUUID: AccountUUID;
  readonly name: string;
  readonly tag?: string;
  /** Absent, with the amounts, when the account could not be read. */
  readonly address?: string;
  readonly amount?: string;
  readonly countervalue?: string;
};

export type AddAccountRow = AddAccountFoundRow & { readonly selected: boolean };

export type AddAccountSection<Row> = {
  readonly id: "used" | "new";
  readonly title: string;
  readonly rows: readonly Row[];
};

export type AddAccountNetworkIcon = {
  readonly ledgerId: string;
  readonly ticker: string;
};

export type AddAccountScanning = {
  readonly title: string;
  readonly sections: readonly AddAccountSection<AddAccountFoundRow>[];
  readonly networkIcon: AddAccountNetworkIcon;
  readonly stopLabel: string;
  readonly onStop: () => void;
};

export type AddAccountIntro = {
  readonly Component: ScanGateComponent;
  readonly onAllow: () => void;
  readonly onCancel: () => void;
};

export type AddAccountViewProps = {
  readonly intro?: AddAccountIntro | null;
  readonly visible: boolean;
  readonly scanning: AddAccountScanning | null;
  readonly scanningBackground?: ReactNode;
  readonly title: string;
  readonly sections: readonly AddAccountSection<AddAccountRow>[];
  readonly networkIcon: AddAccountNetworkIcon;
  readonly notice?: string;
  readonly continueLabel: string;
  readonly canContinue: boolean;
  readonly busy: boolean;
  readonly onToggle: (accountUUID: AccountUUID) => void;
  readonly onEditName?: (accountUUID: AccountUUID) => void;
  readonly onContinue: () => void;
};
