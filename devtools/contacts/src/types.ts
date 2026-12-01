export interface ContactsToolFlag {
  readonly label: string;
  readonly enabled: boolean;
  readonly setEnabled: (enabled: boolean) => void;
  readonly value: unknown;
}

export interface ContactsToolFamilyPreset {
  readonly id: string;
  readonly label: string;
  readonly families: readonly string[];
}

export interface ContactsToolFamilies {
  readonly value: readonly string[];
  readonly presets: readonly ContactsToolFamilyPreset[];
  readonly setValue: (families: readonly string[]) => void;
  readonly applyInput: (input: string) => void;
}

export interface ContactsToolExcludedCurrencyIds {
  readonly value: readonly string[];
  readonly applyInput: (input: string) => void;
}

export interface ContactsToolSwitch {
  readonly value: boolean;
  readonly setValue: (value: boolean) => void;
}

export interface ContactsToolActions {
  readonly loadSamples: () => void;
  readonly loadFromSendHistory: () => void;
  readonly clearContacts: () => void;
  readonly restoreDefaults: () => void;
}

export interface ContactsToolProps {
  readonly flag: ContactsToolFlag;
  readonly newBadge: ContactsToolSwitch;
  readonly families: ContactsToolFamilies;
  readonly excludedCurrencyIds: ContactsToolExcludedCurrencyIds;
  readonly introductionDismissed: ContactsToolSwitch;
  readonly actions: ContactsToolActions;
}

export interface ContactsListSectionModel {
  readonly title: string;
  readonly description: string;
  readonly inputLabel: string;
  readonly placeholder: string;
  readonly values: readonly string[];
  readonly input: string;
  readonly setInput: (input: string) => void;
  readonly apply: () => void;
  readonly canApply: boolean;
  readonly isLocked: boolean;
}
