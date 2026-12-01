import {
  toNewSettingsDestination,
  type LegacySettingsAddress,
  type SettingsDestination,
} from "../../logic/legacySettingsDestinations";
import { useIsSettingsHomeEnabled } from "../SettingsHomeGate/useIsSettingsHomeEnabled";

export type LegacySettingsGateViewModel = Readonly<{
  /** The new section or page behind the legacy address, `null` while the new Settings are off. */
  destination: SettingsDestination | null;
}>;

export function useLegacySettingsGateViewModel(
  address: LegacySettingsAddress,
): LegacySettingsGateViewModel {
  const isNewSettingsEnabled = useIsSettingsHomeEnabled();
  return { destination: isNewSettingsEnabled ? toNewSettingsDestination(address) : null };
}
