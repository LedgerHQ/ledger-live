export interface WalletFeaturesFlagProps {
  readonly label: string;
  readonly enabled: boolean;
  readonly setEnabled: (enabled: boolean) => void;
  readonly value: unknown;
}

export interface WalletFeaturesParam {
  readonly key: string;
  readonly label: string;
  readonly enabled: boolean;
}

export interface WalletFeaturesParamRow {
  readonly key: string;
  readonly label: string;
  readonly isOn: boolean;
  readonly isLocked: boolean;
}

export interface WalletFeaturesAction {
  readonly id: string;
  readonly label: string;
  readonly run: () => void;
}

export interface WalletFeaturesToolProps {
  readonly flag: WalletFeaturesFlagProps;
  readonly params: readonly WalletFeaturesParam[];
  readonly setParam: (key: string, enabled: boolean) => void;
  readonly setAll: (enabled: boolean) => void;
  readonly actions: readonly WalletFeaturesAction[];
}
