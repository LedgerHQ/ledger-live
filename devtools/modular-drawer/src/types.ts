/** A value the user can pick, and the label shown for it. */
export interface ModularDrawerOption {
  readonly value: string;
  readonly label: string;
}

/**
 * The element shown on each side of the asset rows and the network rows.
 * `"undefined"` stands for no element, as in the wallet API's drawer configuration.
 */
export interface ModularDrawerElements {
  readonly assetsLeft: string;
  readonly assetsRight: string;
  readonly networksLeft: string;
  readonly networksRight: string;
}

export interface ModularDrawerFlagProps {
  readonly label: string;
  readonly enabled: boolean;
  readonly setEnabled: (enabled: boolean) => void;
}

interface ModularDrawerControlBase {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
}

export interface ModularDrawerChoiceControl extends ModularDrawerControlBase {
  readonly kind: "choice";
  readonly options: readonly ModularDrawerOption[];
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export interface ModularDrawerToggleControl extends ModularDrawerControlBase {
  readonly kind: "toggle";
  readonly value: boolean;
  readonly onChange: (value: boolean) => void;
}

/** A host-specific setting of how the drawer opens, which the host owns and applies in its actions. */
export type ModularDrawerControl = ModularDrawerChoiceControl | ModularDrawerToggleControl;

export interface ModularDrawerAction {
  readonly id: string;
  readonly label: string;
  readonly appearance?: "accent" | "gray";
  readonly run: (elements: ModularDrawerElements) => void;
}

/** What the host provides besides the flag: how its drawer opens. */
export interface ModularDrawerTriggerProps {
  readonly controls: readonly ModularDrawerControl[];
  readonly actions: readonly ModularDrawerAction[];
  readonly initialElements?: ModularDrawerElements;
}

export interface ModularDrawerToolProps extends ModularDrawerTriggerProps {
  readonly flag: ModularDrawerFlagProps;
}
