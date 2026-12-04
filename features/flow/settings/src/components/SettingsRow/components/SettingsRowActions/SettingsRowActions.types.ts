import type { SettingsRowAction, SettingsRowMenu } from "../../SettingsRow.types";

export type SettingsRowActionsProps = Readonly<{
  buttons: readonly SettingsRowAction[];
  menu?: SettingsRowMenu;
  /** The row title, which titles the menu sheet on mobile. */
  rowTitle: string;
  disabled?: boolean;
  /** The row test id, which the menu button extends. */
  testID?: string;
}>;
