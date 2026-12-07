import { settingsAssetManagementSchema } from "./schema";
import type { SettingsAssetManagementState } from "./types";

type AssetManagementField = keyof SettingsAssetManagementState;

/** The saved keys are the field names, unchanged from before the values moved here. */
export const SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS = Object.keys(
  settingsAssetManagementSchema.shape,
) as AssetManagementField[];

export function settingsAssetManagementToSaved(
  state: SettingsAssetManagementState,
): Record<string, unknown> {
  return Object.fromEntries(SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS.map(key => [key, state[key]]));
}

/** Reads the saved keys it knows, and ignores a value of the wrong type. */
export function settingsAssetManagementFromSaved(
  saved: Record<string, unknown>,
): Partial<SettingsAssetManagementState> {
  const restored: Partial<SettingsAssetManagementState> = {};
  for (const key of SETTINGS_ASSET_MANAGEMENT_SAVED_KEYS) {
    if (settingsAssetManagementSchema.shape[key].safeParse(saved[key]).success) {
      Object.assign(restored, { [key]: saved[key] });
    }
  }
  return restored;
}
