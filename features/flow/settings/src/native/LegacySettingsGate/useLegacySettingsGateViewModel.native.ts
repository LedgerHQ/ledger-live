import { useEffect } from "react";
import {
  toNewSettingsDestination,
  type LegacySettingsAddress,
  type SettingsDestination,
} from "../../logic/legacySettingsDestinations";
import type { SettingsHomeSectionId } from "../../logic/settingsHomeSections";
import { useIsSettingsHomeEnabled } from "../SettingsHomeGate/useIsSettingsHomeEnabled";

export type LegacySettingsGateViewModel = Readonly<{
  /** The new section or page behind the legacy address, `null` while the new Settings are off. */
  destination: SettingsDestination | null;
}>;

export function useLegacySettingsGateViewModel(
  address: LegacySettingsAddress,
  onReplaceSection?: (section: SettingsHomeSectionId) => void,
): LegacySettingsGateViewModel {
  const isNewSettingsEnabled = useIsSettingsHomeEnabled();
  const destination = isNewSettingsEnabled ? toNewSettingsDestination(address) : null;
  const sectionToReplaceWith = destination?.type === "section" ? destination.section : null;

  useEffect(() => {
    if (sectionToReplaceWith) onReplaceSection?.(sectionToReplaceWith);
  }, [sectionToReplaceWith, onReplaceSection]);

  return { destination };
}
