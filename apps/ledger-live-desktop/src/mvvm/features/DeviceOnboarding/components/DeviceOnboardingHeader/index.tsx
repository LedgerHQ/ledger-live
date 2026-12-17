import React from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft, Close } from "@ledgerhq/lumen-ui-react/symbols";

type DeviceOnboardingHeaderProps = Readonly<{
  onBack: () => void;
  onClose: () => void;
}>;

export function DeviceOnboardingHeader({ onBack, onClose }: DeviceOnboardingHeaderProps) {
  const { t } = useTranslation();
  return (
    <div className="relative flex items-center justify-between px-24 pt-40">
      <IconButton
        appearance="no-background"
        size="md"
        icon={ArrowLeft}
        aria-label={t("common.back")}
        onClick={onBack}
      />
      <IconButton
        appearance="no-background"
        size="md"
        icon={Close}
        aria-label={t("common.close")}
        onClick={onClose}
      />
    </div>
  );
}
