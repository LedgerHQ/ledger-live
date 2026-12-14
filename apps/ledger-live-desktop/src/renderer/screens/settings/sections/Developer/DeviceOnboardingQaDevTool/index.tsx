import React, { useCallback } from "react";
import { useNavigate } from "react-router";
import { Button } from "@ledgerhq/lumen-ui-react";
import { SettingsSectionRow } from "~/renderer/screens/settings/SettingsSection";

const COPY = {
  rowTitle: "Device onboarding (QA)",
  rowDesc: "Open the QA screen to start the device onboarding funnel and see its exit.",
  open: "Open",
} as const;

export default function DeviceOnboardingQaDevTool() {
  const navigate = useNavigate();
  const onOpen = useCallback(() => {
    navigate("/settings/developer/device-onboarding-qa");
  }, [navigate]);

  return (
    <SettingsSectionRow title={COPY.rowTitle} desc={COPY.rowDesc}>
      <Button size="sm" appearance="accent" onClick={onOpen}>
        {COPY.open}
      </Button>
    </SettingsSectionRow>
  );
}
