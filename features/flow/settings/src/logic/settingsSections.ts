import { z } from "zod";

/**
 * The desktop tabs, in order. `debug` is a developer section: it is only available once the
 * developer tools are unlocked, and mobile reaches it from its home dev tools.
 */
export const SETTINGS_SECTIONS = [
  "general",
  "assetManagement",
  "security",
  "privacy",
  "about",
  "debug",
] as const;

const SettingsSectionIdSchema = z.enum(SETTINGS_SECTIONS);

export type SettingsSectionId = z.infer<typeof SettingsSectionIdSchema>;

export const DEFAULT_SETTINGS_SECTION: SettingsSectionId = "general";

const DEVELOPER_SETTINGS_SECTIONS: ReadonlySet<SettingsSectionId> = new Set(["debug"]);

export function isSettingsSectionAvailable(
  section: SettingsSectionId,
  developerToolsUnlocked: boolean,
): boolean {
  return developerToolsUnlocked || !DEVELOPER_SETTINGS_SECTIONS.has(section);
}

export function resolveSettingsSection(section: unknown): SettingsSectionId {
  const parsed = SettingsSectionIdSchema.safeParse(section);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS_SECTION;
}
