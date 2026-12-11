import type { SettingsCurrencyState } from "./types";

const SAVED_KEYS = ["counterValue"] as const satisfies readonly (keyof SettingsCurrencyState)[];

export function settingsCurrencySavedKeys(): string[] {
  return [...SAVED_KEYS];
}

export function settingsCurrencyToSaved(state: SettingsCurrencyState): Record<string, unknown> {
  return { counterValue: state.counterValue };
}

/** Reads the saved keys it knows, and ignores a value of the wrong type. */
export function settingsCurrencyFromSaved(
  saved: Record<string, unknown>,
): Partial<SettingsCurrencyState> {
  return typeof saved.counterValue === "string" ? { counterValue: saved.counterValue } : {};
}
