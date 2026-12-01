import { useCallback } from "react";
import { useNavigate, useParams } from "react-router";
import {
  useApolloHiddenSettings,
  type SettingId,
  type SettingsSectionId,
} from "@features/flow-settings";
import { useDeveloperToolsUnlocked } from "./hooks/useDeveloperToolsUnlocked";

/** Apollo is an Android device: desktop only hides the rows the flag params turn on. */
const IS_APOLLO_DEVICE = false;

export type SettingsRouteViewModel = Readonly<{
  subPath: string;
  rowsToHide: readonly SettingId[];
  developerToolsUnlocked: boolean;
  onSelectSection: (section: SettingsSectionId) => void;
  onUnavailableSection: (fallback: SettingsSectionId) => void;
}>;

export function useSettingsRouteViewModel(): SettingsRouteViewModel {
  const navigate = useNavigate();
  const { "*": subPath = "" } = useParams();
  const rowsToHide = useApolloHiddenSettings(IS_APOLLO_DEVICE);
  const developerToolsUnlocked = useDeveloperToolsUnlocked();
  const onSelectSection = useCallback(
    (section: SettingsSectionId) => navigate(`/settings/${section}`),
    [navigate],
  );
  const onUnavailableSection = useCallback(
    (fallback: SettingsSectionId) => navigate(`/settings/${fallback}`, { replace: true }),
    [navigate],
  );

  return { subPath, rowsToHide, developerToolsUnlocked, onSelectSection, onUnavailableSection };
}
