import { toNewSettingsDestination } from "./legacySettingsDestinations";
import { resolveSettingsSection, type SettingsSectionId } from "./settingsSections";
import { SETTINGS_STANDALONE_PAGES, type SettingsStandalonePage } from "./settingsStandalonePages";

/** Addresses the new Settings do not cover yet: they keep the legacy page until their own tickets. */
const SECTIONS_STILL_ON_LEGACY_SETTINGS: ReadonlySet<string> = new Set(["experimental"]);

const DEVELOPER_SECTION = "developer";

export type SettingsRoute = Readonly<{
  showLegacySettings: boolean;
  selectedSection: SettingsSectionId;
  /** The standalone page to show instead of the section tabs, `null` for the tabs. */
  standalonePage: SettingsStandalonePage | null;
  /** The section whose address replaces a legacy one, e.g. `assetManagement` for `accounts`. */
  replaceWith: SettingsSectionId | null;
}>;

function toStandalonePage(requestedSection: string): SettingsStandalonePage | null {
  return SETTINGS_STANDALONE_PAGES.find(page => page === requestedSection) ?? null;
}

function isLegacyQaPage(requestedSection: string, pageSegments: readonly string[]): boolean {
  return requestedSection === DEVELOPER_SECTION && pageSegments.some(segment => segment !== "");
}

function toRenamedSection(requestedSection: string): SettingsSectionId | null {
  const destination = toNewSettingsDestination(requestedSection);
  const isRenamed = destination?.type === "section" && destination.section !== requestedSection;
  return isRenamed ? resolveSettingsSection(destination.section) : null;
}

/** Reads the address after `/settings/`: which page to show and which section to select. */
export function getSettingsRoute(subPath: string, isNewSettingsEnabled: boolean): SettingsRoute {
  const [requestedSection = "", ...pageSegments] = subPath.split("/");
  const showLegacySettings =
    !isNewSettingsEnabled ||
    SECTIONS_STILL_ON_LEGACY_SETTINGS.has(requestedSection) ||
    isLegacyQaPage(requestedSection, pageSegments);
  const replaceWith = showLegacySettings ? null : toRenamedSection(requestedSection);
  return {
    showLegacySettings,
    selectedSection: replaceWith ?? resolveSettingsSection(requestedSection),
    standalonePage: isNewSettingsEnabled ? toStandalonePage(requestedSection) : null,
    replaceWith,
  };
}
