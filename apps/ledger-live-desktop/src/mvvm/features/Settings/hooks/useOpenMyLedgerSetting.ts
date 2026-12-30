import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { toDebugPath } from "@features/flow-settings-debug";
import { useDispatch } from "LLD/hooks/redux";
import { setDeveloperMode } from "~/renderer/actions/settings";

const NEW_SETTINGS_PATHS = {
  provider: `/settings/${toDebugPath({ kind: "menu", section: "configuration" })}`,
  developerMode: "/settings/developer",
};

/** Opens the page of a My Ledger setting. The new Settings hide these pages, so it unlocks them. */
export function useOpenMyLedgerSetting(setting: "provider" | "developerMode"): () => void {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isNewSettingsEnabled = useIsNewSettingsEnabled();

  return useCallback(() => {
    if (!isNewSettingsEnabled) {
      navigate("/settings/experimental");
      return;
    }
    dispatch(setDeveloperMode(true));
    navigate(NEW_SETTINGS_PATHS[setting]);
  }, [navigate, dispatch, isNewSettingsEnabled, setting]);
}
