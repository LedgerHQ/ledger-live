import type { SettingsRowField } from "../../SettingsRow.types";

export type SettingsRowFieldProps = Readonly<{
  field: SettingsRowField;
  /** The row title, which names the field for assistive technologies. */
  rowTitle: string;
  disabled?: boolean;
  /** The row test id, which the field and its button extend. */
  testID?: string;
}>;
