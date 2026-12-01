import React, { type ReactNode } from "react";
import type { LegacySettingsAddress } from "../../logic/legacySettingsDestinations";
import type { SettingsHomeSectionId } from "../../logic/settingsHomeSections";
import type { SettingsStandalonePage } from "../../logic/settingsStandalonePages";
import { useLegacySettingsGateViewModel } from "./useLegacySettingsGateViewModel";

export type LegacySettingsGateProps = Readonly<{
  address: LegacySettingsAddress;
  /** The legacy screen, shown while the new Settings are off. */
  legacySettings: ReactNode;
  /**
   * Called with the new section a legacy address leads to, so the app replaces the legacy screen
   * by that section in its stack. Nothing is shown meanwhile.
   */
  onReplaceSection: (section: SettingsHomeSectionId) => void;
  renderStandalonePage: (page: SettingsStandalonePage) => ReactNode;
}>;

/** Replaces a legacy Settings address by its new section, or shows the legacy screen. */
export function LegacySettingsGate({
  address,
  legacySettings,
  onReplaceSection,
  renderStandalonePage,
}: LegacySettingsGateProps) {
  const { destination } = useLegacySettingsGateViewModel(address, onReplaceSection);

  if (!destination) return <>{legacySettings}</>;
  if (destination.type === "section") return null;

  return <>{renderStandalonePage(destination.page)}</>;
}
