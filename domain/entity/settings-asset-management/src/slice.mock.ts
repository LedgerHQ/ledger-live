import { mockSettingsAssetManagement } from "./schema.mock";
import type { SettingsAssetManagementState } from "./types";

export function mockSettingsAssetManagementSliceState(
  overrides: Partial<SettingsAssetManagementState> = {},
) {
  return { settingsAssetManagement: mockSettingsAssetManagement(overrides) };
}
