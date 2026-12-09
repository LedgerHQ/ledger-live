import { z } from "zod";

/**
 * The desktop tabs, in order. `developer` and `debug` are developer sections: they are only
 * available in developer mode, and mobile reaches them from its home dev tools rather than from
 * the home list.
 */
export const SETTINGS_SECTIONS = [
  "general",
  "assetManagement",
  "security",
  "privacy",
  "about",
  "developer",
  "debug",
] as const;

const SettingsSectionIdSchema = z.enum(SETTINGS_SECTIONS);

export type SettingsSectionId = z.infer<typeof SettingsSectionIdSchema>;

export const DEFAULT_SETTINGS_SECTION: SettingsSectionId = "general";

const DEVELOPER_SETTINGS_SECTIONS: ReadonlySet<SettingsSectionId> = new Set(["developer", "debug"]);

export function isSettingsSectionAvailable(
  section: SettingsSectionId,
  developerMode: boolean,
): boolean {
  return developerMode || !DEVELOPER_SETTINGS_SECTIONS.has(section);
}

export function resolveSettingsSection(section: unknown): SettingsSectionId {
  const parsed = SettingsSectionIdSchema.safeParse(section);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS_SECTION;
}
