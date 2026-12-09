import type { ReactNode } from "react";
import type { SettingId } from "../../logic/hiddenSettings";

export type SettingsRowSelectOption = Readonly<{
  value: string;
  label: string;
  /** Secondary text of the option in the list, e.g. a currency ticker. */
  description?: string;
  /** Shorter text the closed select shows instead of `label`, e.g. a currency ticker. */
  shortLabel?: string;
  /** Visual before the option, in the list and on the closed select, e.g. a crypto icon. */
  leading?: ReactNode;
}>;

export type SettingsRowSegment = Readonly<{ value: string; label: string }>;

export type SettingsRowAction = Readonly<{
  label: string;
  onSelect: () => void;
  /** Defaults to `gray`. */
  appearance?: "gray" | "accent";
  testID?: string;
}>;

export type SettingsRowMenuItem = Readonly<{
  label: string;
  onSelect: () => void;
  /** `red` for an action that cannot be undone. Defaults to `base`. */
  appearance?: "base" | "red";
  testID?: string;
}>;

/** Secondary actions behind a "more" button. */
export type SettingsRowMenu = Readonly<{
  /** Names the "more" button for assistive technologies. */
  label: string;
  items: readonly SettingsRowMenuItem[];
}>;

/** Search field of a long select: options match on label, description or value as the user types. */
export type SettingsRowSearch = Readonly<{ placeholder: string; emptyLabel: string }>;

export type SettingsRowTrailing =
  | Readonly<{ type: "chevron"; onSelect: () => void }>
  | Readonly<{ type: "externalLink"; onSelect: () => void }>
  | Readonly<{ type: "toggle"; value: boolean; onToggle: (value: boolean) => void }>
  | Readonly<{ type: "value"; text: string }>
  | Readonly<{
      type: "select";
      value: string;
      options: readonly SettingsRowSelectOption[];
      onSelectOption: (value: string) => void;
      search?: SettingsRowSearch;
      /** Shown while `value` matches no option. */
      placeholder?: string;
    }>
  | Readonly<{
      type: "stepper";
      value: number;
      min: number;
      max: number;
      /** What the buttons add or remove. Defaults to 1; a decimal step lets the field take decimals. */
      step?: number;
      onValueChange: (value: number) => void;
      decrementLabel: string;
      incrementLabel: string;
    }>
  | Readonly<{ type: "picker"; label: string; onSelect: () => void }>
  | Readonly<{ type: "button"; label: string; onSelect: () => void }>
  | Readonly<{
      type: "textInput";
      value: string;
      placeholder: string;
      onValueChange: (value: string) => void;
      submit: Readonly<{
        label: string;
        onSelect: () => void;
        disabled?: boolean;
        appearance?: SettingsRowAction["appearance"];
      }>;
    }>
  | Readonly<{
      type: "segmented";
      value: string;
      options: readonly SettingsRowSegment[];
      onSelectOption: (value: string) => void;
    }>
  | Readonly<{ type: "actions"; buttons: readonly SettingsRowAction[]; menu?: SettingsRowMenu }>;

export type SettingsRowLink = Readonly<{ label: string; onSelect: () => void }>;

/** A small label under the description, for what the user should be careful with. */
export type SettingsRowTag = Readonly<{
  label: string;
  appearance: "warning" | "error" | "success" | "accent" | "gray";
}>;

/** Full-width text field with an apply button, shown under the title and description. */
export type SettingsRowField = Readonly<{
  value: string;
  placeholder: string;
  onValueChange: (value: string) => void;
  /** Message under the field; without `status` it is a neutral hint. */
  helper?: Readonly<{ text: string; status?: "error" | "success" }>;
  submit: Readonly<{
    label: string;
    onSelect: () => void;
    disabled?: boolean;
    loading?: boolean;
  }>;
}>;

export type SettingsRowProps = Readonly<{
  title: string;
  description?: string;
  descriptionLink?: SettingsRowLink;
  tag?: SettingsRowTag;
  icon?: ReactNode;
  trailing?: SettingsRowTrailing;
  field?: SettingsRowField;
  /** Mobile only: `compact` for a short row with a title alone. Defaults to `expanded`. */
  density?: "expanded" | "compact";
  /** Selects the whole row when its trailing does not handle the selection itself. */
  onSelect?: () => void;
  /** Lets the app hide the row through HiddenSettingsProvider. */
  settingId?: SettingId;
  disabled?: boolean;
  testID?: string;
}>;
