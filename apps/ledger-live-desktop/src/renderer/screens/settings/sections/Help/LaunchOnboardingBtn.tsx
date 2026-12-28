import React, { useCallback } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Track } from "@shared/analytics-react";
import Button from "~/renderer/components/Button";
import { useLaunchOnboardingRoute } from "LLD/features/DeviceOnboarding/entry";

const LaunchOnboardingBtn = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const launchOnboardingRoute = useLaunchOnboardingRoute();

  const handleLaunchOnboarding = useCallback(() => {
    navigate(launchOnboardingRoute);
  }, [navigate, launchOnboardingRoute]);

  return (
    <>
      <Track onUpdate event={"Launch Onboarding from Settings"} />
      <Button primary small onClick={handleLaunchOnboarding}>
        {t("common.launch")}
      </Button>
    </>
  );
};

export default LaunchOnboardingBtn;
