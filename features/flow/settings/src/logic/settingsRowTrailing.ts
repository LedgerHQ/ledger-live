import type {
  SettingsRowSelectOption,
  SettingsRowTrailing,
} from "../components/SettingsRow/SettingsRow.types";

type PressableTrailing = Extract<SettingsRowTrailing, { type: "chevron" | "externalLink" }>;

export function isPressableTrailing(
  trailing: SettingsRowTrailing | undefined,
): trailing is PressableTrailing {
  return trailing?.type === "chevron" || trailing?.type === "externalLink";
}

export function getSelectedOption(
  options: readonly SettingsRowSelectOption[],
  value: string,
): SettingsRowSelectOption | undefined {
  return options.find(option => option.value === value);
}

export function getSelectedOptionLabel(
  options: readonly SettingsRowSelectOption[],
  value: string,
  placeholder?: string,
): string | undefined {
  const selected = getSelectedOption(options, value);
  return selected?.shortLabel ?? selected?.label ?? placeholder;
}
