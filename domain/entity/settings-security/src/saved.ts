import { settingsSecuritySchema } from "./schema";
import type { SettingsSecurityState } from "./types";

/** Keys of the saved `settings` blob, unchanged from before the values moved here. */
export const SETTINGS_SECURITY_SAVED_KEYS = {
  hideBalance: "discreetMode",
  mevProtection: "mevProtection",
  autoLockTimeout: "autoLockTimeout",
} as const satisfies Record<keyof SettingsSecurityState, string>;

type SecurityField = keyof SettingsSecurityState;

/** The saved keys of `fields`, under their legacy names. */
export function settingsSecuritySavedKeys(fields: readonly SecurityField[]): string[] {
  return fields.map(field => SETTINGS_SECURITY_SAVED_KEYS[field]);
}

export function settingsSecurityToSaved(
  state: SettingsSecurityState,
  fields: readonly SecurityField[],
): Record<string, unknown> {
  return Object.fromEntries(
    fields.map(field => [SETTINGS_SECURITY_SAVED_KEYS[field], state[field]]),
  );
}

/** Reads the saved keys it knows, and ignores a value of the wrong type. */
export function settingsSecurityFromSaved(
  saved: Record<string, unknown>,
): Partial<SettingsSecurityState> {
  const restored: Partial<SettingsSecurityState> = {};
  for (const field of Object.keys(SETTINGS_SECURITY_SAVED_KEYS) as SecurityField[]) {
    const value = saved[SETTINGS_SECURITY_SAVED_KEYS[field]];
    if (settingsSecuritySchema.shape[field].safeParse(value).success) {
      Object.assign(restored, { [field]: value });
    }
  }
  return restored;
}
