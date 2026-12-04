import type { SettingsRowTrailing } from "../../SettingsRow.types";

export type SettingsRowStepperTrailing = Extract<SettingsRowTrailing, { type: "stepper" }>;

export type SettingsRowStepperProps = Readonly<{
  trailing: SettingsRowStepperTrailing;
  /** The row title, which names the field for assistive technologies. */
  rowTitle: string;
  disabled?: boolean;
  /** The row test id, which the field and its buttons extend. */
  testID?: string;
}>;
