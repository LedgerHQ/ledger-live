import { z } from "zod";
import type { SettingsHomeSectionId } from "./settingsHomeSections";

/** Addresses of the legacy Settings, from the deeplinks and the desktop tabs. */
export const LEGACY_SETTINGS_ADDRESSES = [
  "general",
  "display",
  "accounts",
  "about",
  "notifications",
] as const;

const LegacySettingsAddressSchema = z.enum(LEGACY_SETTINGS_ADDRESSES);

export type LegacySettingsAddress = z.infer<typeof LegacySettingsAddressSchema>;

const NEW_SECTION_OF_LEGACY_ADDRESS: Readonly<
  Record<LegacySettingsAddress, SettingsHomeSectionId>
> = {
  general: "general",
  display: "general",
  accounts: "assetManagement",
  about: "about",
  notifications: "notifications",
};

export function getNewSettingsSection(address: LegacySettingsAddress): SettingsHomeSectionId {
  return NEW_SECTION_OF_LEGACY_ADDRESS[address];
}

/** The new section an address of the legacy Settings leads to, `null` for any other address. */
export function toNewSettingsSection(address: unknown): SettingsHomeSectionId | null {
  const parsed = LegacySettingsAddressSchema.safeParse(address);
  return parsed.success ? getNewSettingsSection(parsed.data) : null;
}
