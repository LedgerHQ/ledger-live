import React, { type ReactNode } from "react";
import type { LegacySettingsAddress } from "../../logic/legacySettingsDestinations";
import type { SettingsHomeSectionId } from "../../logic/settingsHomeSections";
import type { SettingsStandalonePage } from "../../logic/settingsStandalonePages";
import { useLegacySettingsGateViewModel } from "./useLegacySettingsGateViewModel";

export type LegacySettingsGateProps = Readonly<{
  address: LegacySettingsAddress;
  /** The legacy screen, shown while the new Settings are off. */
  legacySettings: ReactNode;
  /** Content of a section. The app composes it, so the shell never imports a section package. */
  renderSection: (section: SettingsHomeSectionId) => ReactNode;
  renderStandalonePage: (page: SettingsStandalonePage) => ReactNode;
}>;

/** Shows the new section or page a legacy Settings address leads to, or the legacy screen. */
export function LegacySettingsGate({
  address,
  legacySettings,
  renderSection,
  renderStandalonePage,
}: LegacySettingsGateProps) {
  const { destination } = useLegacySettingsGateViewModel(address);

  if (!destination) return <>{legacySettings}</>;

  return (
    <>
      {destination.type === "section"
        ? renderSection(destination.section)
        : renderStandalonePage(destination.page)}
    </>
  );
}
