import type { SettingsConfirmSheetLabels, SettingsRowProps } from "@features/flow-settings";

export type MockAccountsToolRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon" | "settingId"> & { id: string }
>;

export type MockAccountsToolGroupViewProps = Readonly<{
  id: string;
  title: string;
  rows: readonly MockAccountsToolRowViewProps[];
}>;

export type MockAccountsPickerCurrencyViewProps = Readonly<{
  id: string;
  name: string;
  ticker: string;
  isSelected: boolean;
  onToggle: () => void;
  testID: string;
}>;

export type MockAccountsPickerViewProps = Readonly<{
  isOpen: boolean;
  title: string;
  query: string;
  searchPlaceholder: string;
  emptyLabel: string;
  doneLabel: string;
  currencies: readonly MockAccountsPickerCurrencyViewProps[];
  onQueryChange: (query: string) => void;
  onClose: () => void;
}>;

export type MockAccountsConfirmViewProps = Readonly<{
  isOpen: boolean;
  labels: SettingsConfirmSheetLabels;
  isConfirming: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}>;

export type MockAccountsResultViewProps = Readonly<{
  appearance: "success" | "error";
  message: string;
  closeLabel: string;
  onDismiss: () => void;
}>;

export type MockAccountsToolViewProps = Readonly<{
  header?: Readonly<{ title: string; backLabel: string; onBack: () => void }>;
  description: string;
  result?: MockAccountsResultViewProps;
  groups: readonly MockAccountsToolGroupViewProps[];
  picker: MockAccountsPickerViewProps;
  confirm: MockAccountsConfirmViewProps;
  testID: string;
}>;
