import { useCallback } from "react";
import { useNavigate, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { Experiment } from "@ledgerhq/lumen-ui-react/symbols";
import { useFeature } from "@features/platform-feature-flags";
import useExperimental from "~/renderer/hooks/useExperimental";

const EXPERIMENTAL_SETTINGS_URL = "/settings/experimental";
const DEBUG_SETTINGS_URL = "/settings/debug";

export const useExperimentalFeatures = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isExperimental = useExperimental();
  const newSettings = useFeature("newSettings");
  const url = newSettings?.enabled ? DEBUG_SETTINGS_URL : EXPERIMENTAL_SETTINGS_URL;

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
