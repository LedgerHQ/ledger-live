import { useCallback } from "react";
import { useNavigate, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { Experiment } from "@ledgerhq/lumen-ui-react/symbols";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "LLD/hooks/redux";
import useExperimental from "~/renderer/hooks/useExperimental";
import { developerModeSelector } from "~/renderer/reducers/settings";

const EXPERIMENTAL_SETTINGS_URL = "/settings/experimental";
const DEBUG_SETTINGS_URL = "/settings/debug";

export const useExperimentalFeatures = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isExperimental = useExperimental();
  const newSettings = useFeature("newSettings");
  const developerMode = useSelector(developerModeSelector);
  // The new Settings show Debug only in developer mode and send any other visit to General.
  const isDebugOpenable = Boolean(newSettings?.enabled) && developerMode;
  const url = isDebugOpenable ? DEBUG_SETTINGS_URL : EXPERIMENTAL_SETTINGS_URL;

  const handleExperimental = useCallback(() => {
    if (location.pathname !== url) {
      navigate(url);
    }
  }, [navigate, location.pathname, url]);

  return {
    isVisible: isExperimental,
    handleExperimental,
    icon: Experiment,
    tooltip: t("common.experimentalFeature"),
  };
};
