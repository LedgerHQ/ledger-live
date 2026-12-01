import React, { type ReactNode } from "react";
import { HiddenSettingsProvider } from "../../components/HiddenSettingsProvider/HiddenSettingsProvider";
import type { SettingsSectionId } from "../../logic/settingsSections";
import type { SettingsStandalonePage } from "../../logic/settingsRoute";
import { SettingsPage } from "../SettingsPage/SettingsPage";
import { useSettingsGateViewModel } from "./useSettingsGateViewModel";

export type SettingsGateProps = Readonly<{
  /** The address after `/settings/`, e.g. `security` or `developer/info-state-qa`. */
  subPath: string;
  onSelectSection: (section: SettingsSectionId) => void;
  /** Shown while the new Settings are off, and for the sections they do not cover yet. */
  legacySettings: ReactNode;
  /** Rows the app hides, given to `HiddenSettingsProvider`. */
  rowsToHide: unknown;
  /**
   * Shows the developer sections, e.g. Debug. Off by default: without it there is no tab for
   * them and an address to one of them shows General instead.
   */
  developerToolsUnlocked?: boolean;
  /**
   * Called with General when the address names a section that is not available, so the app can
   * replace that address in its history.
   */
  onUnavailableSection?: (fallback: SettingsSectionId) => void;
  /**
   * Content of a section. The app composes it from the section packages, so the shell never
   * imports one. Empty while a section has no content yet.
   */
  renderSection?: (section: SettingsSectionId) => ReactNode;
  /** Content of a standalone page such as Help, shown instead of the section tabs. */
  renderStandalonePage?: (page: SettingsStandalonePage) => ReactNode;
  testID?: string;
}>;

/** Shows the new Settings page behind the flag, or the legacy Settings. */
export function SettingsGate({
  subPath,
  onSelectSection,
  legacySettings,
  rowsToHide,
  developerToolsUnlocked = false,
  onUnavailableSection,
  renderSection,
  renderStandalonePage,
  testID,
}: SettingsGateProps) {
  const { showLegacySettings, selectedSection, standalonePage } = useSettingsGateViewModel({
    subPath,
    developerToolsUnlocked,
    onUnavailableSection,
  });

  if (showLegacySettings) return <>{legacySettings}</>;

  if (standalonePage) {
    return (
      <HiddenSettingsProvider rowsToHide={rowsToHide}>
        {renderStandalonePage?.(standalonePage) ?? null}
      </HiddenSettingsProvider>
    );
  }

  return (
    <HiddenSettingsProvider rowsToHide={rowsToHide}>
      <SettingsPage
        selectedSection={selectedSection}
        onSelectSection={onSelectSection}
        developerToolsUnlocked={developerToolsUnlocked}
        testID={testID}
      >
        {renderSection?.(selectedSection) ?? null}
      </SettingsPage>
    </HiddenSettingsProvider>
  );
}
