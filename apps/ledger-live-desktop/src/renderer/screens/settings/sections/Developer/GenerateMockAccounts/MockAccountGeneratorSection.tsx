import React from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@ledgerhq/lumen-ui-react";
import { SettingsSectionRow as Row } from "../../../SettingsSection";

const MockAccountGeneratorSection = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <Row
      title={t("settings.developer.mockAccounts.title")}
      desc={t("settings.developer.mockAccounts.description")}
      dataTestId="developer-mock-accounts"
    >
      <Button
        size="sm"
        appearance="accent"
        onClick={() => navigate("/settings/developer/mock-accounts-qa")}
      >
        {t("settings.developer.show")}
      </Button>
    </Row>
  );
};

export default MockAccountGeneratorSection;
