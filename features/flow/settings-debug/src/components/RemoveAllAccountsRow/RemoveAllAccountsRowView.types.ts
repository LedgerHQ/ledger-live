import type { SettingsConfirmSheetProps, SettingsRowProps } from "@features/flow-settings";

export type RemoveAllAccountsRowViewProps = Readonly<{
  row: Omit<SettingsRowProps, "icon">;
  confirm: Omit<SettingsConfirmSheetProps, "tone">;
}>;
