import React, { lazy, Suspense, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { SettingsSectionRow } from "~/renderer/screens/settings/SettingsSection";
import { Button } from "@ledgerhq/lumen-ui-react";

const BrazeToolsDialog = lazy(() => import("LLD/features/DynamicContent/Debug"));

const BrazeTools = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const onOpen = useCallback(() => setIsOpen(true), []);
  const onClose = useCallback(() => setIsOpen(false), []);
  return (
    <SettingsSectionRow
      title={t("settings.developer.brazeTools.title")}
      desc={t("settings.developer.brazeTools.description")}
    >
      <Button size="sm" appearance="accent" onClick={onOpen}>
        {t("settings.developer.brazeTools.open")}
      </Button>
      {isOpen && (
        <Suspense fallback={null}>
          <BrazeToolsDialog isOpen onClose={onClose} />
        </Suspense>
      )}
    </SettingsSectionRow>
  );
};
export default BrazeTools;
