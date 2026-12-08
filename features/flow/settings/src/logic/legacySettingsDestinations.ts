import { z } from "zod";
import type { SettingsHomeSectionId } from "./settingsHomeSections";
import type { SettingsStandalonePage } from "./settingsStandalonePages";

const LEGACY_SETTINGS_ADDRESSES = [
  "general",
  "display",
  "accounts",
  "about",
  "notifications",
  "help",
] as const;

const LegacySettingsAddressSchema = z.enum(LEGACY_SETTINGS_ADDRESSES);

/** Addresses of the legacy Settings, from the deeplinks and the desktop tabs. */
export type LegacySettingsAddress = z.infer<typeof LegacySettingsAddressSchema>;

export type SettingsDestination =
  | Readonly<{ type: "section"; section: SettingsHomeSectionId }>
  | Readonly<{ type: "page"; page: SettingsStandalonePage }>;

const NEW_DESTINATION_OF_LEGACY_ADDRESS: Readonly<
  Record<LegacySettingsAddress, SettingsDestination>
> = {
  general: { type: "section", section: "general" },
  display: { type: "section", section: "general" },
  accounts: { type: "section", section: "assetManagement" },
  about: { type: "section", section: "about" },
  notifications: { type: "section", section: "notifications" },
  help: { type: "page", page: "help" },
};

/** Where an address of the legacy Settings leads in the new ones, `null` for any other address. */
export function toNewSettingsDestination(address: unknown): SettingsDestination | null {
  const parsed = LegacySettingsAddressSchema.safeParse(address);
  return parsed.success ? NEW_DESTINATION_OF_LEGACY_ADDRESS[parsed.data] : null;
}
