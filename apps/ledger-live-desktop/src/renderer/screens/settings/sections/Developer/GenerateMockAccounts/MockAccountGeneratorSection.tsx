import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@ledgerhq/lumen-ui-react";
import { MockAccountsTool } from "@features/flow-settings-debug/web";
import { useMockAccountsToolAdapter } from "LLD/features/Settings/sections/mockAccountsTool/useMockAccountsToolAdapter";
import { SettingsSectionRow as Row } from "../../../SettingsSection";

function MockAccountsToolContent() {
  return (
    <div className="pt-8">
      <MockAccountsTool port={useMockAccountsToolAdapter()} />
    </div>
  );
}

const MockAccountGeneratorSection = () => {
  const { t } = useTranslation();
  const [contentExpanded, setContentExpanded] = useState(false);

  const toggleContentVisibility = useCallback(() => {
    setContentExpanded(expanded => !expanded);
  }, []);

  return (
    <Row
      title={t("settings.developer.mockAccounts.title")}
      descContainerStyle={{ maxWidth: undefined }}
      contentContainerStyle={{ marginRight: 0 }}
      childrenContainerStyle={{ alignSelf: "flex-start" }}
      desc={
        contentExpanded ? (
          <MockAccountsToolContent />
        ) : (
          t("settings.developer.mockAccounts.description")
        )
      }
      dataTestId="developer-mock-accounts"
    >
      <Button size="sm" appearance="accent" onClick={toggleContentVisibility}>
        {contentExpanded ? t("settings.developer.hide") : t("settings.developer.show")}
      </Button>
    </Row>
  );
};

export default MockAccountGeneratorSection;
