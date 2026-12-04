import React, { type ReactNode } from "react";
import type { SettingsSectionId, SettingsStandalonePage } from "@features/flow-settings";
import { AssetManagement } from "@features/flow-settings-asset-management";
import { SettingsGate } from "@features/flow-settings/web";
import { General } from "@features/flow-settings-general/web";
import { Privacy } from "@features/flow-settings-privacy";
import { Security } from "@features/flow-settings-security";
import { SettingsLedgerSyncBanner } from "./components/SettingsLedgerSyncBanner";
import { DesktopSettingsPortProvider } from "./DesktopSettingsPortProvider";
import { DesktopAboutSection } from "./sections/about";
import { DesktopDebugSection } from "./sections/debug";
import { DesktopDeveloperSection } from "./sections/developer";
import { DesktopHelpPage } from "./sections/help";
import type { SettingsRouteViewModel } from "./useSettingsRouteViewModel";

function renderSection(section: SettingsSectionId, subPath: string) {
  switch (section) {
    case "general":
      return (
        <>
          <SettingsLedgerSyncBanner />
          <General testID="settings-general" />
        </>
      );
    case "security":
      return <Security testID="settings-security" />;
    case "privacy":
      return <Privacy testID="settings-privacy" />;
    case "assetManagement":
      return <AssetManagement testID="settings-asset-management" />;
    case "about":
      return <DesktopAboutSection />;
    case "developer":
      return <DesktopDeveloperSection />;
    case "debug":
      return <DesktopDebugSection subPath={subPath} />;
    default:
      return null;
  }
}

const renderStandalonePage = (page: SettingsStandalonePage) =>
  page === "help" ? <DesktopHelpPage /> : null;

type SettingsRouteViewProps = Readonly<SettingsRouteViewModel & { legacySettings: ReactNode }>;

export function SettingsRouteView({
  subPath,
  rowsToHide,
  developerMode,
  onSelectSection,
  onReplaceSection,
  legacySettings,
}: SettingsRouteViewProps) {
  return (
    <DesktopSettingsPortProvider>
      <SettingsGate
        subPath={subPath}
        onSelectSection={onSelectSection}
        legacySettings={legacySettings}
        rowsToHide={rowsToHide}
        developerMode={developerMode}
        onReplaceSection={onReplaceSection}
        renderSection={section => renderSection(section, subPath)}
        renderStandalonePage={renderStandalonePage}
        testID="settings-page"
      />
    </DesktopSettingsPortProvider>
  );
}
